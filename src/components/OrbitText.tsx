import type { CSSProperties, ReactNode } from "react";

export interface Ring {
  text: string;
  radius?: number;
  size?: number;
  tilt?: number;
  roll?: number;
  seconds?: number;
  reverse?: boolean;
  className?: string;
}

/**
 * Rings of letters orbiting whatever sits in the middle. The far side of each ring passes behind it.
 * Pass one ring with `text`, or several with `rings` (each on its own axis, so they can cross).
 */
export default function OrbitText({
  text,
  radius = 260,
  size = 30,
  tilt = -14,
  roll = -7,
  seconds = 26,
  rings,
  children,
  className = "",
}: {
  text?: string;
  radius?: number;
  size?: number;
  tilt?: number;
  roll?: number;
  seconds?: number;
  rings?: Ring[];
  children?: ReactNode;
  className?: string;
}) {
  const list: Ring[] = rings ?? [{ text: text ?? "", radius, size, tilt, roll, seconds }];
  return (
    <div className={`orbit ${className}`}>
      <span className="sr-only">{list.map((r) => r.text).join(" ")}</span>
      <div className="orbit-stage">
        <div className="orbit-center">{children}</div>
        {list.map((ring, k) => {
          const R = ring.radius ?? 260, S = ring.size ?? 30;
          const chars = Array.from(ring.text);
          const step = 360 / chars.length;
          return (
            <div
              key={k}
              className={`orbit-axis ${ring.className ?? ""}`}
              style={{ "--r": `min(${R}px, ${(R / 340) * 42}vw)`, transform: `rotateZ(${ring.roll ?? -7}deg) rotateX(${ring.tilt ?? -14}deg)` } as CSSProperties}
            >
              {[false, true].map((back) => (
                <div
                  key={String(back)}
                  className={`orbit-ring${back ? " back" : " front"}${ring.reverse ? " rev" : ""}`}
                  aria-hidden="true"
                  style={{ animationDuration: `${ring.seconds ?? 26}s`, fontSize: `min(${S}px, ${(S / 340) * 42}vw)` }}
                >
                  {chars.map((c, i) => (
                    <span key={i} style={{ transform: `rotateY(${i * step}deg) translateZ(var(--r))` }}>
                      {c}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
