"use client";

import { useRef, type ReactNode } from "react";
import { useScrollProgress } from "./useScrollProgress";

const hands = [
  { className: "warm-left", width: 860, height: 336 },
  { className: "warm-right", width: 860, height: 349 },
  { className: "paneer", width: 960, height: 960 },
  { className: "chai-upright", width: 560, height: 840 },
];

export default function FireCircle({ children,images }: { children: ReactNode; images:Record<string,string> }) {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, "pin");

  return (
    <section className="firecircle" id="the-bonfire" ref={ref}>
      <div className="scene">
        <div className="firecircle-copy">{children}</div>
        <div className="fire-scene" role="img" aria-label="Four hands gather around a bonfire: two warming up, one roasting paneer and one holding a cup of chai.">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="scene-photo" src={images["trip-fire-center"]} alt="" width="1500" height="1000" loading="eager" fetchPriority="low" />
          {hands.map(({ className, width, height }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={className}
              className={`fire-hand ${className}`}
              src={images["trip-fire-"+className]}
              alt=""
              width={width}
              height={height}
              loading="eager" fetchPriority="low"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
