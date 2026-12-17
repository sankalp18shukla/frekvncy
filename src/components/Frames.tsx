"use client";

import { useRef } from "react";

import { useScrollProgress } from "./useScrollProgress";

export default function Frames({ frames, title, note }: { frames: { src: string; caption: string }[]; title: string; note: string }) {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, "through");
  const f = frames.slice(0, 6);
  return (
    <section className="sec frames" ref={ref}>
      <div className="wrap collage">
        <header className="collage-head">
          <span className="smallcaps dim">The archive</span>
          <h2 className="script-title">
            {title}
          </h2>
        </header>
        {f.map((fr, i) => (
          <figure className={`ph ph-${i + 1}`} key={fr.src}>
            <div className="ph-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fr.src} alt={fr.caption} loading="lazy" />
            </div>
            <figcaption className="smallcaps">{fr.caption}</figcaption>
          </figure>
        ))}
        <p className="collage-note smallcaps">{note}</p>
        <div className="seal" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <defs><path id="night-seal" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1 -88 0"/></defs>
            <circle cx="60" cy="60" r="58"/><circle cx="60" cy="60" r="37"/>
            <text><textPath href="#night-seal" textLength="275">FREKVNCY · LUCKNOW · FREKVNCY · LUCKNOW · </textPath></text>
          </svg>
          <span>F</span>
        </div>
      </div>
    </section>
  );
}
