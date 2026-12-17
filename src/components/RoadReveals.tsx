"use client";

import { useEffect } from "react";

export default function RoadReveals() {
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Map<Element, Animation>();
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(entries => {
      let stagger = 0;
      for (const entry of entries) {
        const el = entry.target;
        if (el.matches(".road-dj")) {
          el.toggleAttribute("data-playing", entry.isIntersecting && !motion.matches);
          continue;
        }
        if (!entry.isIntersecting) {
          // Only re-arm after the whole element has passed outside the viewport.
          seen.delete(el);
          animations.get(el)?.cancel();
          animations.delete(el);
          continue;
        }
        if (seen.has(el) || motion.matches || el.matches(":focus-within")) continue;
        seen.add(el);
        const image = el.matches("figure, img, .dj-sleeve, .ride-atlas");
        const record = el.matches(".dj-vinyl");
        const start: Keyframe = image
          ? { opacity: 0, translate: "0 -38px", scale: ".965", clipPath: "inset(0 0 32% round 10px)" }
          : { opacity: 0, translate: "0 -23px" };
        const end: Keyframe = image
          ? { opacity: 1, translate: "0 0", scale: "1", clipPath: "inset(0 0 0 round 0)" }
          : { opacity: 1, translate: "0 0" };
        const frames = record
          ? [{ translate: "0 0" }, { translate: "32% 0" }]
          : [start, { opacity: 1, translate: "0 2px", offset: .78 }, end];
        const animation = el.animate(frames, {
          duration: record ? 1000 : image ? 820 : 650,
          easing: "cubic-bezier(.22,.7,.28,1)",
          fill: "backwards",
          delay: record ? 420 : el.closest(".trip-story-photos") ? 0 : Math.min(3,stagger++) * 60,
        });
        animations.set(el, animation);
        animation.onfinish = () => animations.delete(el);
      }
    });
    const elements = document.querySelectorAll(`
      main:has([data-road]) :is(
        .trip-lettering, .trip-poster-meta, .trip-fare, .trip-story-copy > *,
        .trip-story-photos figure, .trip-story-summary img, .trip-story-summary .lede,
        .trip-story-summary li, .ride-panel, .ride-atlas, .ride + .wrap,
        .sec:not(.trip-story) h2, .days li, .firecircle-copy > *, .night-head p,
        .night-strip figure, .trip-villa-gallery figure, .sec > .wrap > .dim,
        .trip-villa-gallery + p, .road-dj, .dj-sleeve, .dj-vinyl, .dj-copy > p,
        .passes-intro > p, .checkout, .closed, .faq details),
      body:has([data-road]) .footer-grid > *`);
    const sync = () => {
      observer.disconnect();
      animations.forEach(animation => animation.cancel());
      animations.clear();
      elements.forEach(el => {
        seen.delete(el);
        if (!motion.matches) observer.observe(el);
        else el.removeAttribute("data-playing");
      });
    };
    sync();
    motion.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      animations.forEach(animation => animation.cancel());
    };
  }, []);
  return null;
}
