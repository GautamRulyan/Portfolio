// Floating gold motes in the air between the camera and the scene.
export function createDust(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const mobile = window.matchMedia('(max-width: 767px)').matches;
  const COUNT = mobile ? 28 : 64;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // One pre-rendered glow sprite instead of shadowBlur per particle.
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const s = sprite.getContext('2d');
  const g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,232,170,1)');
  g.addColorStop(0.25, 'rgba(240,190,90,.55)');
  g.addColorStop(1, 'rgba(226,173,79,0)');
  s.fillStyle = g;
  s.fillRect(0, 0, 32, 32);

  let w = 0, h = 0;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const motes = Array.from({ length: COUNT }, () => ({
    x: Math.random(), y: Math.random(),
    z: 0.3 + Math.random() * 0.7,           // depth: nearer motes are bigger, faster
    phase: Math.random() * Math.PI * 2,
    drift: (Math.random() - 0.5) * 0.004,
  }));

  return {
    draw(dt, mx = 0, my = 0, alpha = 1) {
      ctx.clearRect(0, 0, w, h);
      if (alpha <= 0.01) return;
      ctx.globalCompositeOperation = 'lighter';
      for (const m of motes) {
        m.y -= dt * 0.012 * m.z;
        m.x += dt * m.drift;
        m.phase += dt * 1.6;
        if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
        if (m.x < -0.05) m.x = 1.05; else if (m.x > 1.05) m.x = -0.05;
        const size = 3 + m.z * 9;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(m.phase));
        ctx.globalAlpha = tw * m.z * alpha;
        const px = m.x * w + mx * 30 * m.z;
        const py = m.y * h + my * 18 * m.z;
        ctx.drawImage(sprite, px - size / 2, py - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
