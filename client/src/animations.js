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
    { opacity: 0, y: isSmallScreen() ? 18 : 30 },
    {
      opacity: 1,
      y: 0,
      duration: 0.9,
      stagger: 0.09,
      ease: 'power3.out',
      overwrite: 'auto',
      clearProps: 'transform,opacity',
    }
  );
  // Inline styles from GSAP now own the reveal; drop the pre-paint guard.
  document.documentElement.classList.remove('ts-anim-pending');
}

function revealSections() {
  const y = isSmallScreen() ? 18 : 32;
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
      { opacity: 0, y },
      {
        opacity: 1,
        y: 0,
        duration: 0.85,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: section, start: 'top 88%', once: true },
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
  gsap.set(cards, { opacity: 0, y: isSmallScreen() ? 14 : 24 });
  ScrollTrigger.batch(cards, {
    start: 'top 94%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        opacity: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.07,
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
    gsap.to(state, {
      value: target,
      duration: 1.6,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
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

const api = {
  // Called on first load and after every view change.
  refresh(view) {
    if (prefersReducedMotion()) {
      document.documentElement.classList.remove('ts-anim-pending');
      return;
    }
    pruneStaleTriggers();
    revealHero();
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
