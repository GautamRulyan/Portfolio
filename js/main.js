import { createClouds } from './clouds.js';
import { createDust } from './dust.js';
import { createCine } from './cine.js';
import { initOrbits, initCounters } from './orbit.js';
import { initNav, initDialog, initSound, initCvLink } from './ui.js';

const root = document.documentElement;
root.classList.add('js');

initDialog(document.getElementById('btn-write'), document.getElementById('dlg-message'));
initSound(document.getElementById('btn-sound'));
initCvLink(document.getElementById('link-cv'));
const yr = document.getElementById('yr');
if (yr) yr.textContent = new Date().getFullYear();

const scenes = [...document.querySelectorAll('.scene')];
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Stacked fallback: ordinary scrolling between full-height scenes.
let goTo = (i) => scenes[i]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
const nav = initNav((i) => goTo(i));

const indexFromHash = () => scenes.findIndex((s) => '#' + s.id === location.hash);

function stacked() {
  root.classList.remove('cine', 'ready', 'no-clouds');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        const i = scenes.indexOf(e.target);
        nav.setActive(i, i / (scenes.length - 1));
      }
    });
  }, { threshold: 0.5 });
  scenes.forEach((s) => io.observe(s));
}

function cinematic() {
  root.classList.add('cine');
  let clouds = null;
  try {
    clouds = createClouds(document.querySelector('.fx-clouds'));
  } catch (err) {
    console.warn('Clouds unavailable:', err);
  }
  if (!clouds) root.classList.add('no-clouds');
  let dust = null;
  try { dust = createDust(document.querySelector('.fx-dust')); } catch { /* decorative */ }

  const cine = createCine({
    clouds,
    dust,
    onScene: (i) => {
      nav.setActive(i, i / (scenes.length - 1));
      const id = scenes[i]?.id;
      if (id) history.replaceState(null, '', i === 0 ? location.pathname : '#' + id);
    },
  });
  initOrbits();
  initCounters();
  goTo = cine.goTo;
  const start = indexFromHash();
  if (start > 0) cine.goTo(start, true);
  window.addEventListener('hashchange', () => { const k = indexFromHash(); if (k >= 0) cine.goTo(k); });
}

if (reduce) {
  stacked();
} else {
  try {
    cinematic();
  } catch (err) {
    console.error('Cinematic mode failed, showing the stacked layout:', err);
    stacked();
  }
}
