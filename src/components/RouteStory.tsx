"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useScrollProgress } from "./useScrollProgress";

export interface RideStop {
  name: string;
  lat: number;
  lng: number;
  km: number;
  out: number; // minutes after midnight on day one, outbound
  back: number; // minutes after midnight on the last day, return
  outNote: string;
  backNote: string;
}

// Station coordinates on the illustrated atlas, ordered along NH30.
const stations: Record<string, [number, number]> = {
  Lucknow: [411, 548], Sitapur: [319, 473], Shahjahanpur: [180, 423],
  Bareilly: [148, 340], Baheri: [218, 310], Kichha: [257, 288],
  Haldwani: [207, 243], Kathgodam: [212, 219], Bhimtal: [246, 183],
};

function smooth(pts: [number, number][]) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const arrival = .44;
const departure = .56;

export default function RouteStory({ stops,atlas }: { stops: RideStop[]; atlas:string }) {
  const ref = useRef<HTMLElement>(null);
  const roadRef = useRef<SVGPathElement>(null);
  const litRef = useRef<SVGPathElement>(null);
  const busRef = useRef<HTMLCanvasElement>(null);
  const heading = useRef(0);
  const model = useRef<ReturnType<typeof import("./travellerModel").createTraveller> | null>(null);

  useEffect(() => {
    const canvas = busRef.current!;
    let cancelled = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      import("./travellerModel").then(({ createTraveller }) => {
        if (cancelled) return;
        model.current = createTraveller(canvas);
        model.current.draw(heading.current);
        canvas.dataset.ready = "true";
      }).catch(() => {
        // Keep the flat overhead marker when WebGL is unavailable.
        canvas.dataset.ready = "false";
      });
    }, { rootMargin: "800px" });
    observer.observe(canvas);
    return () => {
      cancelled = true;
      observer.disconnect();
      model.current?.dispose();
      model.current = null;
    };
  }, []);

  const lens = useRef<number[]>([]);
  const [ui, setUi] = useState({ stop: stops[0].name, note: stops[0].outNote, phase: "out", passed: 0 });

  const pts = useMemo(() => stops.map((s) => stations[s.name]), [stops]);
  const d = useMemo(() => smooth(pts), [pts]);
  const total = stops[stops.length - 1].km;

  useEffect(() => {
    // Path length at each stop, so the bus moves by real kilometres.
    const road = roadRef.current!;
    const L = road.getTotalLength();
    const N = 800;
    const samples = Array.from({ length: N + 1 }, (_, i) => road.getPointAtLength((L * i) / N));
    lens.current = pts.map(([x, y]) => {
      let best = 0, bd = Infinity;
      samples.forEach((p, i) => {
        const dd = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (dd < bd) { bd = dd; best = i; }
      });
      return (L * best) / N;
    });
    lens.current[0] = 0;
    lens.current[lens.current.length - 1] = L;
    litRef.current!.style.strokeDasharray = `${L}`;
    litRef.current!.style.strokeDashoffset = `${L}`;
  }, [pts]);

  useScrollProgress(ref, "pin", (p) => {
    const road = roadRef.current;
    const bus = busRef.current;
    if (!road || !bus || !lens.current.length) return;
    const L = road.getTotalLength();
    const parked = p >= arrival && p <= departure;
    const back = p > departure;
    const km = total * clamp(back ? (1 - p) / (1 - departure) : p / arrival);
    // where are we between stops
    let i = 0;
    while (i < stops.length - 2 && km > stops[i + 1].km) i++;
    const a = stops[i], b = stops[i + 1];
    const f = clamp((km - a.km) / Math.max(1, b.km - a.km));
    const len = lens.current[i] + (lens.current[i + 1] - lens.current[i]) * f;
    const pt = road.getPointAtLength(len);
    const before = road.getPointAtLength(Math.max(0, len - 15));
    const after = road.getPointAtLength(Math.min(L, len + 15));
    const angle = Math.atan2(after.y - before.y, after.x - before.x) + (back ? Math.PI : 0);
    bus.style.left = (pt.x / 600 * 100) + "%";
    bus.style.top = (pt.y / 750 * 100) + "%";
    bus.style.setProperty("--heading", angle + "rad");
    if (angle !== heading.current) {
      heading.current = angle;
      model.current?.draw(angle);
    }
    litRef.current!.style.strokeDashoffset = String(L - len);
    // One stable caption per leg, held while the traveller is at the villa.
    const current = back ? (f < .03 ? a : b) : (f > .97 ? b : a);
    const phase = parked ? "villa" : back ? "back" : "out";
    const stop = parked ? "Bhimtal" : current.name;
    const note = parked ? "New Year’s Eve at the villa, above the lake." : back ? current.backNote : current.outNote;
    const passed = stops.filter(s => s.km <= km + .5).length;
    setUi(u => u.stop === stop && u.phase === phase && u.note === note && u.passed === passed
      ? u : { stop, phase, note, passed });
  });

  return (
    <section className="ride" ref={ref} id="the-ride" aria-label="The road trip, step by step">
      <div className="ride-stick">
        <div className="ride-map wrap">
          <div className="ride-panel">
            <span className="smallcaps">The ride &nbsp; / &nbsp; {ui.phase === "villa" ? "At the villa" : ui.phase === "back" ? "Homeward" : "Into the hills"}</span>
            <h2 className={ui.stop === stops[0].name || ui.stop === stops[stops.length - 1].name ? "ride-terminal" : undefined}>
              {ui.stop}
            </h2>
            <p>{ui.note}</p>
            <div className="ride-legs">
              {["Lucknow","Bhimtal","Home"].map((label,i) =>
                <span key={label} aria-current={i === ["out","villa","back"].indexOf(ui.phase) ? "step" : undefined}>{label}</span>)}
            </div>
          </div>
          <div className="ride-atlas">
            <svg viewBox="0 0 600 750" role="img" aria-label="Illustrated route from Lucknow through Bareilly and Haldwani to Bhimtal">
              <image href={atlas} width="600" height="750" opacity=".84" />
              <path ref={roadRef} className="road-base" d={d} />
              <path ref={litRef} className="road-lit" d={d} />
              {stops.map((s, i) => {
                const [x, y] = pts[i];
                const end = i === 0 || i === stops.length - 1;
                const passed = i < ui.passed;
                const left = ["Lucknow", "Haldwani", "Shahjahanpur"].includes(s.name);
                return (
                  <g key={s.name} className={`town${passed ? " passed" : ""}${end ? " end" : ""}`}>
                    {end && <circle className="terminal-ring" cx={x} cy={y} r={16} />}
                    <circle cx={x} cy={y} r={end ? 11 : 5} />
                    {(end || ["Sitapur", "Shahjahanpur", "Bareilly", "Kichha", "Haldwani"].includes(s.name)) && (
                      <text x={left ? x - (s.name === "Shahjahanpur" ? 10 : 60) : x + 62} y={y + (s.name === "Shahjahanpur" ? 49 : 9)} textAnchor={left ? "end" : "start"}>
                        {s.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            <canvas ref={busRef} className="bus-on-map" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
