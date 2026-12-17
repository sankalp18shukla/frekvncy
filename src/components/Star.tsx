import type { CSSProperties } from "react";

/**
 * A four-point star glint. It turns slowly on its own axis and flares brighter every few seconds.
 * Place it inside a positioned parent; `style` sets left/top, `--s` its size and `--d` its timing offset.
 */
export default function Star({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <span className={`star4 ${className}`} style={style} aria-hidden="true">
      <svg viewBox="-50 -50 100 100">
        <g className="star4-turn">
          <path className="star4-thin" d="M0 -50 C 1.6 -6 6 -1.6 50 0 C 6 1.6 1.6 6 0 50 C -1.6 6 -6 1.6 -50 0 C -6 -1.6 -1.6 -6 0 -50 Z" transform="rotate(45) scale(0.62)" />
          <path className="star4-main" d="M0 -50 C 3 -9 9 -3 50 0 C 9 3 3 9 0 50 C -3 9 -9 3 -50 0 C -9 -3 -3 -9 0 -50 Z" />
          <circle className="star4-core" r="5.5" />
        </g>
      </svg>
    </span>
  );
}
