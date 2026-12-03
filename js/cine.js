// The camera. Scroll position → which scene, how far the camera has pushed in,
// how much cloud is in front of the lens, and how visible each plaque is.
// Each scene owns an equal slice of the track; the last and first EDGE of every
// slice is spent flying through cloud, so the scene swap happens behind a full veil.

const EDGE = 0.13;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

// Cloud warmth per scene: dusk scenes glow gold, the night scenes stay cooler.
const WARM = [1, 0.75, 0.55, 0.6, 0.45, 0.85];

export function createCine({ clouds, dust, onScene }) {
  const scenes = [...document.querySelectorAll('.scene')];
  const N = scenes.length;
  const parts = scenes.map((el) => ({
    el,
    far: el.querySelector('.layer--far'),
    fg: el.querySelector('.layer--fg'),
    ui: el.querySelector('.scene-ui'),
    imgs: [...el.querySelectorAll('img')],
  }));
  const hero = scenes[0];

  let lenis = null;
  if (window.Lenis) {
    try {
      lenis = new window.Lenis({ lerp: 0.13, smoothWheel: true, wheelMultiplier: 1.15, touchMultiplier: 1.4 });
      document.querySelectorAll('.plaque, dialog').forEach((el) => el.setAttribute('data-lenis-prevent', ''));
    } catch (err) {
      console.warn('Smooth scroll unavailable:', err);
      lenis = null;
    }
  }

  let maxScroll = 1;
  const measure = () => { maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); };
  measure();
  window.addEventListener('resize', measure);

  // Mouse parallax, eased so the world drifts rather than snaps.
  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  // The opening: clouds start closed over the hero and part once its art has decoded.
  let intro = 1;
  let introStart = null;
  const beginIntro = () => {
    if (introStart !== null) return;
    introStart = performance.now();
    document.documentElement.classList.add('ready');
  };
  Promise.all(hero.querySelectorAll('img').length
    ? [...hero.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))
    : []).then(beginIntro);
  setTimeout(beginIntro, 4000);

  const loaded = new Set();
  const warm = (k) => {
    if (k < 0 || k >= N || loaded.has(k)) return;
    loaded.add(k);
    parts[k].imgs.forEach((img) => { img.loading = 'eager'; });
  };

  const state = { i: -1, t: 0, p: 0, cover: 1 };
  let last = performance.now();

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (lenis) lenis.raf(now);

    mx += (tx - mx) * Math.min(1, dt * 3);
    my += (ty - my) * Math.min(1, dt * 3);

    const y = lenis ? lenis.scroll : window.scrollY;
    const p = clamp(y / maxScroll);
    const f = Math.min(p * N, N - 1e-4);
    const i = Math.floor(f);
    const t = f - i;

    if (i !== state.i) {
      parts.forEach((s, k) => { if (k === i) s.el.setAttribute('data-active', ''); else s.el.removeAttribute('data-active'); });
      warm(i); warm(i + 1); warm(i - 1);
      state.i = i;
      onScene?.(i);
    }

    // Cloud in front of the lens: closes over the last EDGE, parts over the first EDGE.
    let cover = 0;
    if (t > 1 - EDGE && i < N - 1) cover = smooth(1 - EDGE, 1, t);
    else if (t < EDGE && i > 0) cover = 1 - smooth(0, EDGE, t);
    if (introStart !== null && intro > 0) intro = 1 - easeInOut(clamp((now - introStart) / 2600));
    cover = Math.max(cover, intro);

    // After the veil parts, a low bank of cloud drifts down and settles along the floor of the scene.
    const rest = i === 0 ? 0.85 : 1 + (1 - smooth(EDGE * 0.5, EDGE + 0.3, t)) * 0.8;

    // Camera push: the foreground rushes past faster than the sky, and the push
    // accelerates into the cloud bank as the scene ends.
    const s = parts[i];
    const rush = smooth(1 - EDGE * 1.6, 1, t) * (i < N - 1 ? 1 : 0);
    const arrive = (1 - smooth(0, EDGE * 1.6, t)) * (i > 0 ? 1 : 0);
    if (s.far) s.far.style.transform = `translate3d(${(-mx * 10).toFixed(2)}px, ${(-my * 6 - t * 18).toFixed(2)}px, 0) scale(${(1.02 + t * 0.05 + rush * 0.08 - arrive * 0.02).toFixed(4)})`;
    if (s.fg) s.fg.style.transform = `translate3d(${(-mx * 34).toFixed(2)}px, ${(-my * 16 - t * 30).toFixed(2)}px, 0) scale(${(1.04 + t * 0.12 + rush * 0.45 + arrive * 0.12).toFixed(4)})`;
    if (!clouds) s.el.style.opacity = (1 - cover * 0.97).toFixed(3);

    // Plaque visibility.
    if (s.ui) {
      let op, shift;
      if (i === 0) {
        op = 1 - smooth(0.5, 0.68, t);
        shift = -smooth(0.5, 0.68, t) * 40;
      } else {
        const inn = smooth(0.12, 0.24, t);
        const out = i === N - 1 ? 1 : 1 - smooth(0.8, 0.88, t);
        op = inn * out;
        shift = (1 - inn) * 36 - (1 - out) * 36;
      }
      op *= 1 - cover;
      s.ui.style.opacity = op.toFixed(3);
      s.ui.style.transform = `translate3d(${(mx * 6).toFixed(2)}px, ${(shift + my * 4).toFixed(2)}px, 0)`;
      s.ui.style.pointerEvents = op < 0.3 ? 'none' : '';
    }

    clouds?.draw(now / 1000, cover, WARM[i] ?? 1, rest);
    dust?.draw(dt, mx, my, 1 - cover);

    state.t = t; state.p = p; state.cover = cover;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Jump to a scene, landing where its plaque is fully in view.
  const goTo = (k, immediate = false) => {
    k = clamp(k, 0, N - 1);
    const target = k === 0 ? 0 : ((k + 0.45) / N) * maxScroll;
    if (lenis) lenis.scrollTo(target, { immediate, duration: immediate ? 0 : 1.0 + Math.abs(k - state.i) * 0.22 });
    else window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' });
  };

  // Keyboard users tabbing into a scene's controls get carried to that scene.
  document.addEventListener('focusin', (e) => {
    const k = scenes.findIndex((el) => el.contains(e.target));
    if (k >= 0 && k !== state.i) goTo(k, true);
  });

  window.__cine = { goTo, state, N };
  return { goTo, state };
}
