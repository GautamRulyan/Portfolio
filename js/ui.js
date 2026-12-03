// Interface pieces that work in both cinematic and stacked modes.

// Every [data-goto] link jumps to a scene; the rail reflects the active one.
export function initNav(goTo) {
  document.querySelectorAll('[data-goto]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      goTo(Number(a.dataset.goto));
    });
  });
  const links = [...document.querySelectorAll('.rail a[data-goto]')];
  const fill = document.querySelector('.rail');
  return {
    setActive(i, progress) {
      links.forEach((a, k) => a.setAttribute('aria-current', String(k === i)));
      if (fill) fill.style.setProperty('--progress', progress.toFixed(4));
    },
  };
}

export function initDialog(openBtn, dialog) {
  if (!openBtn || !dialog || typeof dialog.showModal !== 'function') return;
  openBtn.addEventListener('click', () => dialog.showModal());
  dialog.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}

export function initSound(button) {
  if (!button) return;
  let ctx = null;
  let master = null;
  let oscs = [];
  let on = false;
  let stopTimer = null;
  const FADE = 0.6;

  const build = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.connect(master);
    // Soft pad: detuned sine/triangle stack on a low D (matches the legacy drone register).
    [[144, 'sine', -4], [144, 'triangle', 5], [216, 'sine', 3], [288, 'sine', -6]].forEach(([f, type, detune]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = type === 'triangle' ? 0.5 : 1;
      o.connect(g);
      g.connect(filter);
      o.start();
      oscs.push(o);
    });
    return true;
  };

  const render = () => {
    button.setAttribute('aria-pressed', String(on));
    const label = button.querySelector('span'); if (label) label.textContent = on ? 'Sound on' : 'Sound off';
  };

  const fadeTo = (v) => {
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(v, t + FADE);
  };

  button.addEventListener('click', async () => {
    try {
      if (!on) {
        if (!ctx && !build()) return;
        clearTimeout(stopTimer);
        await ctx.resume();
        fadeTo(0.05);
        on = true;
      } else {
        on = false;
        if (ctx) {
          fadeTo(0);
          stopTimer = setTimeout(() => { if (!on) ctx.suspend().catch(() => {}); }, FADE * 1000 + 100);
        }
      }
    } catch (err) {
      console.warn('Audio unavailable:', err);
      on = false;
    }
    try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch { /* storage blocked */ }
    render();
  });

  // Never auto-start: a stored 'on' preference still needs a click (autoplay policy).
  render();
}

// Hide the CV link when the PDF has not been supplied yet (link is visible by default for no-JS).
export async function initCvLink(link) {
  if (!link) return;
  try {
    const res = await fetch(link.getAttribute('href'), { method: 'HEAD' });
    if (!res.ok) link.hidden = true;
  } catch {
    link.hidden = true;
  }
}
