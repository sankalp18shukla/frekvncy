"use client";

import { useEffect, useRef } from "react";

// Horizontal and vertical burst positions, launch delay, radius, colour.
const volleys = [
  [.20, .25, 0, .19, "#ffc273"],
  [.79, .22, .43, .16, "#ff949b"],
  [.12, .68, .89, .12, "#ffbb83"],
  [.86, .69, 1.25, .17, "#ffcf84"],
  [.52, .16, 1.91, .12, "#ffe5aa"],
  [.30, .78, 2.4, .14, "#ff9192"],
  [.69, .81, 2.62, .13, "#ffc370"],
] as const;

export default function ToastFireworks({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!active) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = false;
    let w = 0, h = 0;
    const resize = new ResizeObserver(() => {
      const scale = Math.min(2, devicePixelRatio);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * scale;
      canvas.height = h * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    });
    resize.observe(canvas);

    function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
      const gradient = c.createRadialGradient(x,y,0,x,y,r);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color + "00");
      c.fillStyle = gradient;
      c.fillRect(x-r,y-r,r*2,r*2);
    }

    const start = performance.now();
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (!w || !h) return;
      ctx.clearRect(0,0,w,h);
      ctx.globalCompositeOperation = "lighter";
      const seconds = (now - start) / 1000;
      for (const [x,y,delay,size,color] of volleys) {
        if (seconds < delay) continue;
        const age = (seconds - delay) % 3.95;
        const t = age - .58;
        if (t > 1.85) continue;
        const cx = w*x, cy = h*y;
        const radius = Math.min(w*1.23,h)*size;
        ctx.strokeStyle = color;
        ctx.lineCap = "round";
        if (t < 0) {
          for (let i=0; i<23; i++) {
            const f = Math.max(0, 1-age/.58+i*.012);
            const px = cx + (w*.5-cx)*.23*f;
            const py = cy + (h-cy)*(.48*f + .52*f*f);
            ctx.globalAlpha = (1-i/23)**2;
            if (!i) glow(ctx,px,py,10,color);
            ctx.fillStyle = i ? color : "#fffcd8";
            ctx.fillRect(px-1,py,2,4);
          }
          continue;
        }
        ctx.globalAlpha = .45*Math.exp(-t*5);
        glow(ctx,cx,cy,radius*.78,color);
        ctx.lineWidth = w < 600 ? .95 : 1.35;
        for (let i=0; i<86; i++) {
          const angle = i*2.39996 + delay;
          const reach = radius*(.42+.58*((i*37)%83)/83);
          const life = 1.05+(i%9)*.1;
          if (t >= life) continue;
          const dx = Math.cos(angle)*reach, dy = Math.sin(angle)*reach;
          const distance = 1-Math.exp(-3*t);
          const tail = Math.max(0,t-.105);
          const behind = 1-Math.exp(-3*tail);
          const px = cx+dx*distance, py = cy+dy*distance+radius*.23*t*t;
          ctx.globalAlpha = (1-(t/life)**2)*(.76+.24*Math.sin(i+24*t));
          ctx.beginPath();
          ctx.moveTo(cx+dx*behind,cy+dy*behind+radius*.23*tail*tail);
          ctx.lineTo(px,py);
          ctx.stroke();
          if (i%3 === 0) {
            ctx.fillStyle = "#ffedbe";
            ctx.fillRect(px-1,py-1,2,2);
          }
        }
      }
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (visible && !motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0,0,w,h);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    document.addEventListener("visibilitychange",sync);
    motion.addEventListener("change",sync);
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange",sync);
      motion.removeEventListener("change",sync);
      ctx.clearRect(0,0,w,h);
    };
  },[active]);
  return <canvas className="toast-sky" ref={ref} aria-hidden="true" />;
}
