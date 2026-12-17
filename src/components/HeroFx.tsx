"use client";

import { useEffect, useRef } from "react";

/**
 * The two live details on the home photo: steam curling off the hot chocolate
 * and sparks spitting from the sparkler. Both sit at fixed points of the photo (in %),
 * so they stay on the mug and the sparkler at every screen size.
 */
export default function HeroFx() {
  return (
    <>
      <Steam />
      <Sparks />
    </>
  );
}

function Steam() {
  return (
    <svg className="fx-steam" viewBox="0 0 100 220" aria-hidden="true" focusable="false">
      <defs>
        <filter id="fx-steam-f" x="-60%" y="-10%" width="220%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves="2" seed="7" result="n">
            <animate attributeName="baseFrequency" dur="11s" values="0.018 0.05;0.024 0.075;0.018 0.05" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="18" />
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
        <linearGradient id="fx-steam-fade" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="fx-steam-m">
          <rect x="-50" y="0" width="200" height="220" fill="url(#fx-steam-fade)" />
        </mask>
      </defs>
      <g mask="url(#fx-steam-m)">
        <g filter="url(#fx-steam-f)">
          <path className="wisp w1" d="M48 220 C 30 185 66 160 50 128 C 34 98 64 70 46 40 C 36 22 50 8 52 0" />
          <path className="wisp w2" d="M56 220 C 72 188 40 165 56 135 C 70 108 40 82 58 52 C 66 36 56 16 60 0" />
          <path className="wisp w3" d="M44 220 C 54 196 34 176 44 150 C 54 124 30 104 42 76 C 50 58 40 30 44 0" />
        </g>
      </g>
    </svg>
  );
}

type P = { x: number; y: number; vx: number; vy: number; life: number; age: number; w: number; hot: boolean };

function Sparks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, id = 0, last = performance.now(), visible = true;
    const parts: P[] = [];

    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(cv);

    const spawn = (n: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.16 + Math.random() * 0.49) * w; // px per second, relative to the canvas
        parts.push({ x: 0, y: 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s - w * 0.05, life: 0.21 + Math.random() * 0.41, age: 0, w: 0.4 + Math.random() * 1.1, hot: Math.random() < 0.35 });
      }
    };

    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      // the burning tip: a flickering glow
      const flick = 0.75 + Math.random() * 0.25;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.16 * flick);
      g.addColorStop(0, "rgba(255,250,230,0.95)");
      g.addColorStop(0.25, "rgba(255,214,140,0.55)");
      g.addColorStop(1, "rgba(255,160,60,0)");
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.16 * flick, 0, Math.PI * 2);
      ctx.fill();

      if (!still) spawn(Math.round(dt * (210 + Math.random()*125)));
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.age += dt;
        if (p.age > p.life) {
          // some sparks split once more, like a real sparkler
          if (p.hot && !still) {
            for (let k = 0; k < 3; k++) {
              const a = Math.random() * Math.PI * 2, s = w * (0.06 + Math.random() * 0.12);
              parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.12 + Math.random() * 0.18, age: 0, w: 0.5, hot: false });
            }
          }
          parts.splice(i, 1);
          continue;
        }
        p.vy += w * 0.35 * dt; // a little gravity
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const k = 1 - p.age / p.life;
        const tail = 0.047;
        ctx.strokeStyle = `rgba(255,${200 + Math.round(55 * k)},${120 + Math.round(110 * k)},${(0.9 * k).toFixed(3)})`;
        ctx.lineWidth = p.w;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx + p.x, cy + p.y);
        ctx.lineTo(cx + p.x - p.vx * tail, cy + p.y - p.vy * tail);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const loop = (t: number) => {
      if (visible) draw(t);
      else last = t;
      id = requestAnimationFrame(loop);
    };
    if (still) { spawn(45); draw(performance.now()+45); }
    else id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas className="fx-sparks" ref={ref} aria-hidden="true" />;
}
