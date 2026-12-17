"use client";

import { useEffect, useRef } from "react";

/**
 * One background behind every page, with no section edges: a deep wine gradient that slowly
 * shifts in tone as you scroll down the page, soft glows drifting on their own, and a velvet grain.
 */
export default function SiteBackground() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let id = 0, last = -1;
    const tick = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      if (Math.abs(p - last) > 0.0005) {
        last = p;
        el.style.setProperty("--sp", p.toFixed(4));
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="site-bg" ref={ref} aria-hidden="true">
      <div className="bg-tone" />
      <div className="bg-glow g1" />
      <div className="bg-glow g2" />
      <div className="bg-glow g3" />
      <div className="bg-silk" />
      <div className="bg-grain" />
      <div className="bg-vignette" />
    </div>
  );
}
