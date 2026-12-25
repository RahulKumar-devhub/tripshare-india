// Premium motion layer — GSAP (+ ScrollTrigger) and Lenis only.
//
// This module is loaded with a dynamic import() from App.jsx, so GSAP and
// Lenis land in their own chunk and never block first paint. Everything
// here animates transform/opacity only (no layout work, no CLS), and the
// whole layer is a no-op for prefers-reduced-motion users. Lenis smooth
// scrolling is additionally disabled on coarse-pointer (touch) devices,
// where native momentum scrolling is smoother than any JS imitation.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isCoarsePointer = () =>
  window.matchMedia('(pointer: coarse)').matches;
const isSmallScreen = () => window.matchMedia('(max-width: 767px)').matches;

let lenis = null;
let started = false;

function startSmoothScroll() {
  if (isCoarsePointer()) return; // touch: keep native scrolling, zero jank risk
  lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    syncTouch: false,
    // Let modals / drawers scroll natively instead of the page behind them.
    prevent: (node) =>
      Boolean(node?.closest?.('.modal-backdrop, [data-lenis-prevent]')),
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

function revealHero() {
  const items = gsap.utils
    .toArray('[data-hero-reveal]')
    .filter((el) => !el.dataset.tsAnimated);
  if (!items.length) {
    document.documentElement.classList.remove('ts-anim-pending');
    return;
  }
  items.forEach((el) => {
    el.dataset.tsAnimated = '1';
  });
  gsap.fromTo(
    items,
    { opacity: 0, y: isSmallScreen() ? 46 : 60, scale: 0.97 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 1.0,
      stagger: 0.13,
      ease: 'power3.out',
      overwrite: 'auto',
      clearProps: 'transform,opacity',
    }
  );
  // Inline styles from GSAP now own the reveal; drop the pre-paint guard.
  document.documentElement.classList.remove('ts-anim-pending');
}

function revealSections() {
  const y = isSmallScreen() ? 56 : 80;
  gsap.utils.toArray('main section').forEach((section) => {
    if (section.dataset.tsAnimated) return;
    // The hero section has its own choreographed reveal.
    if (section.querySelector('[data-hero-reveal]')) {
      section.dataset.tsAnimated = '1';
      return;
    }
    section.dataset.tsAnimated = '1';
    gsap.fromTo(
      section,
      { opacity: 0, y, scale: 0.96 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 1.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: section, start: 'top 92%', once: true },
      }
    );
  });
}

function revealCards() {
  // Home grids only: staggered card entrances. Other pages keep the
  // calmer whole-section reveal so forms/filters are never hidden.
  const cards = gsap.utils
    .toArray('main section .grid > *')
    .filter((el) => !el.dataset.tsCardAnimated);
  if (!cards.length) return;
  cards.forEach((el) => {
    el.dataset.tsCardAnimated = '1';
  });
  gsap.set(cards, { opacity: 0, y: isSmallScreen() ? 48 : 64, scale: 0.94 });
  ScrollTrigger.batch(cards, {
    start: 'top 95%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out',
        overwrite: true,
        // Clearing transform hands hover-lift back to CSS (.ts-card).
        clearProps: 'transform,opacity',
      }),
  });
  // Safety net: anything still hidden after 4s (e.g. layout changed under
  // ScrollTrigger) is simply shown — content must never stay invisible.
  window.setTimeout(() => {
    cards.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const inView = rect.top < window.innerHeight && rect.bottom > 0;
      if (el.isConnected && inView && getComputedStyle(el).opacity === '0') {
        gsap.set(el, { clearProps: 'transform,opacity' });
      }
    });
  }, 4000);
}

function countUpStats() {
  gsap.utils.toArray('[data-count]').forEach((el) => {
    if (el.dataset.tsCounted) return;
    el.dataset.tsCounted = '1';
    const target = parseFloat(el.dataset.count);
    if (!Number.isFinite(target)) return;
    const suffix = el.dataset.countSuffix || '';
    const decimals = (el.dataset.count.split('.')[1] || '').length;
    const state = { value: 0 };
    el.textContent = `${(0).toFixed(decimals)}${suffix}`;
    gsap.to(state, {
      value: target,
      duration: 2.2,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 96%', once: true },
      onStart: () => gsap.fromTo(el, { scale: 0.75 }, { scale: 1, duration: 0.7, ease: 'back.out(2)', clearProps: 'transform' }),
      onUpdate: () => {
        el.textContent = `${state.value.toFixed(decimals)}${suffix}`;
      },
      onComplete: () => {
        el.textContent = `${target.toFixed(decimals)}${suffix}`;
      },
    });
  });
}

function pruneStaleTriggers() {
  ScrollTrigger.getAll().forEach((trigger) => {
    if (trigger.trigger && !trigger.trigger.isConnected) trigger.kill();
  });
}


// --- Visible interactivity: tilt, magnetic buttons, parallax, cursor glow ---
const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

function cardTilt() {
  if (!finePointer()) return;
  gsap.utils.toArray('.ts-card').forEach((card) => {
    if (card.dataset.tsTilt) return;
    card.dataset.tsTilt = '1';
    card.style.transformStyle = 'preserve-3d';
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.45, ease: 'power3.out' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.45, ease: 'power3.out' });
    const ty = gsap.quickTo(card, 'y', { duration: 0.45, ease: 'power3.out' });
    gsap.set(card, { transformPerspective: 900 });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      ry(px * 11); rx(-py * 11); ty(-8); card.style.setProperty('--mx', ((px + 0.5) * 100) + '%'); card.style.setProperty('--my', ((py + 0.5) * 100) + '%');
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); ty(0); });
  });
}

function magneticButtons() {
  if (!finePointer()) return;
  gsap.utils.toArray('.btn-saffron, .ts-btn').forEach((btn) => {
    if (btn.dataset.tsMagnetic) return;
    btn.dataset.tsMagnetic = '1';
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.18);
      yTo((e.clientY - r.top - r.height / 2) * 0.28);
    });
    btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

function heroParallax() {
  const img = document.querySelector('[data-hero-parallax]');
  if (!img || img.dataset.tsParallax) return;
  img.dataset.tsParallax = '1';
  gsap.fromTo(img, { yPercent: -6, scale: 1.12 }, {
    yPercent: 6, scale: 1.12, ease: 'none',
    scrollTrigger: { trigger: img.closest('section') || img, start: 'top top', end: 'bottom top', scrub: true },
  });
}

let cursorGlow = null;
function cursorGlowInit() {
  if (!finePointer() || cursorGlow) return;
  cursorGlow = document.createElement('div');
  cursorGlow.id = 'ts-cursor-glow';
  document.body.appendChild(cursorGlow);
  const xTo = gsap.quickTo(cursorGlow, 'left', { duration: 0.5, ease: 'power3.out' });
  const yTo = gsap.quickTo(cursorGlow, 'top', { duration: 0.5, ease: 'power3.out' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
}

function scrollProgress() {
  if (document.getElementById('ts-scroll-progress')) return;
  const bar = document.createElement('div'); bar.id = 'ts-scroll-progress';
  document.body.appendChild(bar);
  gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
}
function heroMouseParallax() {
  const hero = document.querySelector('[data-hero-parallax]')?.closest('section');
  if (!hero || hero.dataset.tsMouse || !finePointer()) return;
  hero.dataset.tsMouse = '1';
  const orbs = hero.querySelectorAll('.ts-hero-orb');
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    orbs.forEach((o, i) => gsap.to(o, { x: px * (30 + i * 25), duration: 0.8, ease: 'power3.out', overwrite: 'auto' }));
    gsap.to(hero.querySelector('h1'), { x: px * 10, y: py * 6, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
  });
}
function pageTransition() {
  const main = document.querySelector('main');
  if (!main) return;
  gsap.fromTo(main, { opacity: 0.35, y: 14 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' });
}

const api = {
  // Called on first load and after every view change.
  refresh(view) {
    if (prefersReducedMotion()) {
      document.documentElement.classList.remove('ts-anim-pending');
      return;
    }
    pruneStaleTriggers();
    pageTransition();
    cursorGlowInit();
    scrollProgress();
    heroMouseParallax();
    revealHero(); // hero img motion = CSS Ken Burns (.ts-kenburns)
    cardTilt();
    magneticButtons();
    revealSections();
    if (view === 'home') {
      revealCards();
      countUpStats();
    }
    ScrollTrigger.refresh();
    // Async API data can swap card heights shortly after mount.
    window.setTimeout(() => ScrollTrigger.refresh(), 700);
  },
  scrollToTop() {
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  },
};

export function initAnimations() {
  if (started) return api;
  started = true;
  if (prefersReducedMotion()) {
    document.documentElement.classList.remove('ts-anim-pending');
    return api;
  }
  startSmoothScroll();
  return api;
}
