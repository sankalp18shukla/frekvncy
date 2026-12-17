"use client";

import { useRef, type ReactNode } from "react";
import { useScrollProgress } from "./useScrollProgress";

/** Event poster: a full-bleed photo that drifts slower than the page, with the title over it. */
type PosterHeroProps = {
  image: string;
  alt: string;
  children: ReactNode;
};

export default function PosterHero({ image, alt, children }: PosterHeroProps) {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, "out");
  return (
    <section className="poster" ref={ref}>
      <div className="poster-bg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={alt} />
      </div>
      {children}
    </section>
  );
}
