"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { useScrollProgress } from "./useScrollProgress";

/** An image that drifts inside its frame as the frame scrolls past. */
export default function ParallaxImg({ src, alt, className = "", style, children }: { src: string; alt: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, "through");
  return (
    <div className={className} ref={ref}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="eager" fetchPriority="low" style={style} />
      {children}
    </div>
  );
}
