// Revolving 3D displays. Each [data-orbit] holds cards that turn into view one at a
// time on their own, pausing on each so it can be read; hovering the front card holds
// it. Four ways of turning, one per section:
//   ring  – cards on a horizontal cylinder (achievements, like an armillary sphere)
//   drum  – cards on a vertical drum that rolls upward (teaching ledgers)
//   prism – a four-sided prism that turns a face at a time (projects)
//   stack – a fanned stack of manuscripts; the top sheet slides away to the back (research)

const DWELL = { ring: 3.6, drum: 5, prism: 6, stack: 5 };

function placeCard(mode, rel, n, w, h) {
  if (mode === 'ring') {
    const a = (rel * 360) / n;
    const r = w * 1.05;
    const f = Math.cos((a * Math.PI) / 180);
    return [`translateZ(${-r}px) rotateY(${a}deg) translateZ(${r}px)`, f > 0 ? 0.1 + 0.9 * Math.pow(f, 1.4) : 0];
  }
  if (mode === 'drum') {
    const a = rel * 34;
    const r = h * 1.15;
    const d = Math.abs(rel);
    return [`translateZ(${-r}px) rotateX(${-a}deg) translateZ(${r}px)`, Math.max(0, 1 - d)];
  }
  if (mode === 'prism') {
    const a = (rel * 360) / n;
    const r = w / 2 / Math.tan(Math.PI / n);
    const f = Math.cos((a * Math.PI) / 180);
    return [`translateZ(${-r}px) rotateY(${a}deg) translateZ(${r}px)`, f > 0 ? 0.15 + 0.85 * f : 0];
  }
  // stack: rel in [0, n). The sheet leaving the top (rel > n-1) slides out to the left.
  if (rel > n - 1) {
    const x = rel - n; // -1 … 0
    return [`translate3d(${x * 115}%, ${x * 6}%, 0) rotate(${x * 14}deg)`, 1 + x];
  }
  return [`translate3d(${rel * 2}rem, ${-rel * 1.5}rem, ${-rel * 60}px) rotate(${rel * 2.6}deg)`, 1 - rel * 0.22];
}

function initOne(el) {
  const root = document.documentElement;
  const mode = el.dataset.orbit || 'ring';
  const stage = el.querySelector('.orbit-stage');
  const cards = [...el.querySelectorAll('.orbit-card')];
  const btns = [...el.querySelectorAll('[data-to]')];
  const scene = el.closest('.scene');
  const n = cards.length;
  const mod = (k, m = n) => ((k % m) + m) % m;

  let target = 0, pos = 0, timer = 0, hold = false, front = -1, w = 0, h = 0, sized = false;

  // Cards share one height: the tallest card's natural height.
  const size = () => {
    if (!root.classList.contains('cine')) return;
    cards.forEach((c) => { c.style.minHeight = ''; });
    h = Math.max(...cards.map((c) => c.offsetHeight));
    w = cards[0].offsetWidth;
    cards.forEach((c) => { c.style.minHeight = h + 'px'; });
    stage.style.height = h + 'px';
    sized = true;
  };
  window.addEventListener('resize', () => { sized = false; });
  document.fonts?.ready.then(() => { sized = false; });

  const markFront = (k) => {
    if (k === front) return;
    front = k;
    cards.forEach((c, i) => { c.classList.toggle('is-front', i === k); c.inert = i !== k; });
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
  };

  btns.forEach((b) => b.addEventListener('click', () => {
    let d = mod(Number(b.dataset.to) - mod(target));
    if (mode !== 'stack' && d > n / 2) d -= n;
    target += d;
    timer = 0;
  }));
  el.addEventListener('pointermove', (e) => { hold = !!e.target.closest?.('.orbit-card.is-front'); });
  el.addEventListener('pointerleave', () => { hold = false; });

  let last = performance.now();
  const tick = (now) => {
    const real = Math.min(0.5, (now - last) / 1000);
    last = now;
    requestAnimationFrame(tick);
    if (!root.classList.contains('cine') || !scene?.hasAttribute('data-active')) return;
    if (!sized) size();
    if (!hold && (timer += real) > DWELL[mode]) { timer = 0; target += 1; }
    pos += (target - pos) * Math.min(1, Math.min(real, 0.25) * (mode === 'prism' ? 3 : 4));
    if (Math.abs(target - pos) < 1e-4) pos = target;
    cards.forEach((c, i) => {
      const rel = mode === 'stack' ? mod(i - pos) : mod(i - pos + n / 2) - n / 2;
      const [t, o] = placeCard(mode, rel, n, w, h);
      c.style.transform = t;
      c.style.opacity = Math.max(0, o).toFixed(3);
      if (mode === 'stack') c.style.zIndex = String(rel > n - 1 ? n + 1 : Math.round(n - rel));
    });
    markFront(mod(Math.round(pos)));
  };
  markFront(0);
  requestAnimationFrame(tick);
  return { mode, get front() { return front; } };
}

export function initOrbits() {
  const all = [...document.querySelectorAll('[data-orbit]')].map(initOne);
  window.__orbits = Object.fromEntries(all.map((o, i) => [document.querySelectorAll('[data-orbit]')[i].closest('.scene').id, o]));
  window.__orbit = window.__orbits.achievements;
  return all;
}

export function initCounters() {
  document.querySelectorAll('.figures').forEach((dl) => {
    const scene = dl.closest('.scene');
    const nums = [...dl.querySelectorAll('dd')].map((dd) => ({ dd, to: Number(dd.textContent) }));
    if (!scene || nums.some((x) => Number.isNaN(x.to))) return;
    const run = () => {
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / 1400);
        const e = 1 - Math.pow(1 - p, 3);
        nums.forEach(({ dd, to }) => { dd.textContent = String(Math.round(to * e)); });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    new MutationObserver(() => { if (scene.hasAttribute('data-active')) run(); })
      .observe(scene, { attributes: true, attributeFilter: ['data-active'] });
  });
}
