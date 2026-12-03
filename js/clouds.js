// Live volumetric-looking cloud banks rendered in a single fragment shader.
// cover = 0 → clear sky, cover = 1 → screen fully clouded. Clouds roll in from the
// left/right edges and part from the centre, so a transition reads as flying through.

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform float uCover;
uniform float uRest;
uniform float uWarm;

float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<4;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}
float field(vec2 w){return fbm(w)*.85+noise(w*.45+3.1)*.33;}

void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  float asp=uRes.x/uRes.y;
  vec2 p=vec2(uv.x*asp,uv.y)*1.55;
  float t=uTime*.035;
  float q=fbm(p*.7+vec2(t,-t*.6));
  vec2 w=p+.55*vec2(q,q*.7)+vec2(t*.7,0.);
  float d=field(w);
  float side=abs(uv.x-.5)*2.;

  // Transition banks: roll in from the sides, part from the centre.
  float th=mix(1.75,-.35,uCover);
  float dens=uCover>.001?smoothstep(th,th+.28,d+(side*.75+(1.-uv.y)*.18)*(1.-uCover*.55)):0.;

  // Resting bank: after each transition a low cloud sea settles along the bottom.
  float low=1.-uv.y;
  float rf=d*.75+low*low*1.25*uRest+side*side*.3*uRest;
  dens=max(dens,smoothstep(1.02,1.32,rf)*min(uRest,1.)*.92);
  if(dens<.002){gl_FragColor=vec4(0.);return;}

  float d2=field(w+vec2(-.12,.1));
  float lit=clamp((d-d2)*3.2+.62,0.,1.);
  vec3 shadow=vec3(.40,.41,.57);
  vec3 light=mix(vec3(.9,.88,.86),vec3(1.,.87,.64),uWarm);
  vec3 col=mix(shadow,light,lit)*mix(.72,1.,max(uWarm,uCover));
  col+=vec3(.95,.62,.25)*pow(lit,4.)*.18*uWarm;
  col=mix(col,light*.93,uCover*uCover*.4);
  float al=dens*.97;
  gl_FragColor=vec4(col*al,al);
}`;

export function createClouds(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const u = {
    res: gl.getUniformLocation(prog, 'uRes'),
    time: gl.getUniformLocation(prog, 'uTime'),
    cover: gl.getUniformLocation(prog, 'uCover'),
    warm: gl.getUniformLocation(prog, 'uWarm'),
    rest: gl.getUniformLocation(prog, 'uRest'),
  };

  // Clouds are soft: render at reduced resolution and let CSS scale them up.
  const scale = window.matchMedia('(max-width: 767px)').matches ? 0.3 : 0.38;
  const resize = () => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  window.addEventListener('resize', resize);

  let cleared = false;
  return {
    draw(timeSec, cover, warm = 1, rest = 0) {
      if (cover <= 0.001 && rest <= 0.001) {
        if (!cleared) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); cleared = true; }
        return;
      }
      cleared = false;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, timeSec);
      gl.uniform1f(u.cover, Math.min(1, cover));
      gl.uniform1f(u.warm, warm);
      gl.uniform1f(u.rest, rest);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
