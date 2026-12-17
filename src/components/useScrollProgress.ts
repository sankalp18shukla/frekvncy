"use client";

import { useEffect, type RefObject } from "react";

/**
 * Writes scroll progress into a CSS variable on the element every frame.
 * mode "through": 0 when the element's top enters the bottom of the screen, 1 when its bottom leaves the top.
 * mode "out":     0 when the element's top is at the top of the screen, 1 when it has scrolled one screen up.
 * mode "pin":     0 → 1 across a tall element whose child is sticky.
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  mode: "through" | "out" | "pin" = "through",
  onFrame?: (p: number) => void,
  varName = "--p",
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let id = 0;
    let last = -1;
    const tick = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      let p: number;
      if (mode === "out") p = -r.top / vh;
      else if (mode === "pin") p = -r.top / Math.max(1, r.height - vh);
      else p = (vh - r.top) / (vh + r.height);
      p = Math.min(1, Math.max(0, p));
      if (Math.abs(p - last) > 0.0004) {
        last = p;
        el.style.setProperty(varName, p.toFixed(4));
        onFrame?.(p);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, mode, varName]);
}
