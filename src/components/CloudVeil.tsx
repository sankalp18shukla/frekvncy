"use client";

import { useEffect, useRef } from "react";

// Interpolate a fixed noise field so neighboring wisps move together.
function makeNoise() {
  const grid = new Float32Array(64 * 64);
  let seed = 419;
  for (let i = 0; i < grid.length; i++) {
    seed = (seed * 16807) % 2147483647;
    grid[i] = seed / 2147483647;
  }
  const sample = (x: number, y: number) => grid[(x & 63) + (y & 63) * 64];
  const smooth = (v: number) => v * v * (3 - 2 * v);
  return (x: number, y: number) => {
    const col = Math.floor(x);
    const row = Math.floor(y);
    const u = smooth(x - col);
    const v = smooth(y - row);
    const top = sample(col, row) * (1 - u) + sample(col + 1, row) * u;
    const bottom = sample(col, row + 1) * (1 - u) + sample(col + 1, row + 1) * u;
    return top * (1 - v) + bottom * v;
  };
}

export default function CloudVeil({background}:{background:string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const noise = makeNoise();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frame = ctx.createImageData(canvas.width, canvas.height);
    let last = 0;
    let time = 0;
    let scroll = 0;
    let id = 0;

    function draw(now: number) {
      if (!motion.matches) id = requestAnimationFrame(draw);
      const elapsed = Math.min(80, now - last);
      if (elapsed < 40 && !motion.matches) return;
      last = now;
      time += elapsed * 0.00019;
      scroll += (window.scrollY / window.innerHeight - scroll) * (1 - Math.exp(-elapsed / 520));
      const phase = time + scroll * 0.12;
      canvas.parentElement!.style.setProperty("--past-hero", String(Math.min(1, Math.max(0, scroll))));
      const aspect = window.innerWidth / window.innerHeight;
      const scale = Math.sqrt(aspect);
      const drift = 0.46 * Math.sin(phase);
      const curl = 0.37 * Math.cos(phase * 0.87);
      for (let y = 0; y < frame.height; y++) {
        for (let x = 0; x < frame.width; x++) {
          const u = 4 * scale * x / frame.width;
          const v = 4 * y / (frame.height * scale);
          const a = u + noise(u + drift, v + curl) * 1.25;
          const b = v + noise(u - curl + 21, v + drift) * 1.1;
          const density = 0.55 * noise(a, b) + 0.3 * noise(2 * a + curl, 2 * b)
            + 0.15 * noise(4 * a, 4 * b - drift);
          const offset = (y * frame.width + x) * 4;
          frame.data[offset] = 85 + density * 115;
          frame.data[offset + 1] = 8 + density * 16;
          frame.data[offset + 2] = 29 + density * 26;
          frame.data[offset + 3] = Math.max(0, density - 0.26) * 152;
        }
      }
      ctx!.putImageData(frame, 0, 0);
    }
    function restart() {
      cancelAnimationFrame(id);
      draw(performance.now());
    }
    motion.addEventListener("change", restart);
    restart();
    return () => {
      cancelAnimationFrame(id);
      motion.removeEventListener("change", restart);
    };
  }, []);
  return <div className="trip-room" style={{backgroundImage:`url("${background}")`}}><canvas className="cloud-veil" width={160} height={112} ref={ref} aria-hidden="true" /></div>;
}
