"use client";

import { useEffect } from "react";

export default function RoadReveals() {
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sleeve = document.querySelector<HTMLElement>(".road-dj .dj-sleeve");
    let frame = 0;
    function slideRecord() {
      frame = 0;
      if (!sleeve) return;
      const top = sleeve.getBoundingClientRect().top;
      const t = Math.min(1, Math.max(0, (innerHeight * .94 - top) / (innerHeight * .48)));
      sleeve.style.setProperty("--slide", (32 * t * t * (3 - 2 * t)) + "%");
    }
    function queueSlide() {
      if (!frame && !motion.matches && !CSS.supports("animation-timeline: view()")) frame = requestAnimationFrame(slideRecord);
    }
    const animations = new Set<Animation>();
    const observer = new IntersectionObserver(entries => {
      let stagger = 0;
      for (const entry of entries) {
        const el = entry.target;
        if (el.matches(".road-dj")) {
          el.toggleAttribute("data-playing", entry.isIntersecting && !motion.matches);
          continue;
        }
        if (!entry.isIntersecting) continue;
        // Keep revealed photos visible when scrolling back or restoring a page.
        observer.unobserve(el);
        if (motion.matches || el.matches(":focus-within") || entry.boundingClientRect.top < innerHeight * .55) continue;
        const image = el.matches("figure, img, .ride-atlas");
        const animation = el.animate([
          { opacity: image ? .55 : 0, translate: image ? "0 12px" : "0 -18px" },
          { opacity: 1, translate: "0 0" }
        ], {
          duration: image ? 460 : 600,
          easing: "cubic-bezier(.22,.7,.28,1)",
          fill: "backwards",
          delay: image ? 0 : Math.min(3,stagger++) * 50,
        });
        animations.add(animation);
        animation.onfinish = () => animations.delete(animation);
      }
    });
    const elements = document.querySelectorAll(`
      main:has([data-road]) :is(
        .trip-lettering, .trip-poster-meta, .trip-fare, .trip-story-copy > *,
        .trip-story-photos figure, .trip-story-summary img, .trip-story-summary .lede,
        .trip-story-summary li, .ride-panel, .ride-atlas, .ride + .wrap,
        .sec:not(.trip-story) h2, .days li, .firecircle-copy > *, .night-head p,
        .night-strip figure, .trip-villa-gallery figure, .sec > .wrap > .dim,
        .trip-villa-gallery + p, .road-dj, .dj-copy > p,
        .passes-intro > p, .checkout, .closed, .faq details),
      body:has([data-road]) .footer-grid > *`);
    const sync = () => {
      observer.disconnect();
      animations.forEach(animation => animation.cancel());
      animations.clear();
      cancelAnimationFrame(frame);
      frame = 0;
      sleeve?.style.removeProperty("--slide");
      queueSlide();
      elements.forEach(el => {
        if (!motion.matches) observer.observe(el);
        else el.removeAttribute("data-playing");
      });
    };
    window.addEventListener("scroll", queueSlide, { passive: true });
    window.addEventListener("resize", queueSlide);
    sync();
    motion.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queueSlide);
      window.removeEventListener("resize", queueSlide);
      motion.removeEventListener("change", sync);
      animations.forEach(animation => animation.cancel());
    };
  }, []);
  return null;
}
