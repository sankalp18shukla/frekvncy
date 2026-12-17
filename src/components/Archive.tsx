"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface ArchiveItem {
  slug: string;
  title: string;
  when: string;
  kind: string;
  image: string;
  upcoming: boolean;
}

type Shape = "sun" | "heart" | "diya" | "circle" | "arch";

/** Each night's photo shows through a shape that suits it: a sun for sunsets, a heart for Thanksgiving, a diya for Diwali, a circle for the road. */
export function shapeFor(slug: string, title = ""): Shape {
  const s = `${slug} ${title}`.toLowerCase();
  if (s.includes("sunset")) return "sun";
  if (s.includes("thx") || s.includes("thanks")) return "heart";
  if (s.includes("diwali")) return "diya";
  if (s.includes("road")) return "circle";
  return "arch";
}

/** Big list of nights. On desktop a photo of the night follows the cursor in its own shape while you hover a row. */
export default function Archive({ items }: { items: ArchiveItem[] }) {
  const peek = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<{ src: string; shape: Shape } | null>(null);

  useEffect(() => {
    const el = peek.current!;
    let x = 0, y = 0, tx = 0, ty = 0, id = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX + 28;
      ty = e.clientY - 170;
    };
    const loop = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${(tx - x) * 0.03}deg)`;
      id = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", move);
    id = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(id);
    };
  }, []);

  return (
    <>
      <ul className="archive" onPointerLeave={() => setImg(null)}>
        {items.map((e) => (
          <li key={e.slug}>
            <Link href={`/events/${e.slug}`} onPointerEnter={() => setImg({ src: e.image, shape: shapeFor(e.slug, e.title) })}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={`archive-thumb shape-${shapeFor(e.slug, e.title)}`} src={e.image} alt="" loading="lazy" />
              <span className="when">{e.when}</span>
              <span className="t">{e.title}</span>
              <span className={`k${e.upcoming ? " soon" : ""}`}>{e.upcoming ? "Coming up" : e.kind}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className={`peek${img ? " on" : ""}`} ref={peek} aria-hidden="true">
        {img && (
          <div className={`peek-in shape-${img.shape}`} key={img.src}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.src} alt="" />
          </div>
        )}
      </div>
    </>
  );
}
