"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Guest, ScanResult } from "@/lib/door";
import Camera from "./Camera";

type EventOption = { id: string; title: string; dates: string };
const endpoint = "/api/admin/qr-verification";
const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

async function request(path: string, options?: RequestInit) {
  const response = await fetch(path, { ...options, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (response.status === 401) window.location.reload();
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

export default function Scanner({ events, initialEvent, initialGuests }: {
  events: EventOption[]; initialEvent: string; initialGuests: Guest[];
}) {
  const [event, setEvent] = useState(initialEvent);
  const [rows, setRows] = useState<Guest[] | null>(initialGuests);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [camera, setCamera] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<ScanResult | {status:"error"} | null>(null);
  const [offline, setOffline] = useState(false);
  const sequence = useRef(0);
  const active = events.find(e => e.id === event)!;
  const reload = useCallback(async () => {
    const id = ++sequence.current;
    try {
      const data = await request(endpoint + "?event=" + encodeURIComponent(event));
      if (id !== sequence.current) return;
      setRows(data);
      setOffline(false);
    } catch {
      if (id === sequence.current) setOffline(true);
    }
  }, [event]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) void reload(); };
    refresh();
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      sequence.current++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload]);

  const close = useCallback(() => setCamera(false), []);
  const scan = useCallback(async (qr: string) => {
    setCamera(false);
    setChecking(true);
    try {
      const data: ScanResult = await request(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event, qr }),
      });
      setResult(data);
      if ("checkedIn" in data) {
        setRows(old => old?.map(r => r.reference === data.reference ? { ...r, checkedIn: data.checkedIn } : r) ?? null);
      }
    } catch {
      setResult({ status: "error" });
    } finally {
      setChecking(false);
      void reload();
    }
  }, [event, reload]);

  const guests = rows ?? [];
  const arrived = guests.filter(g => g.checkedIn);
  const count = (list: Guest[]) => list.reduce((n, g) => n + g.qty, 0);
  const shown = guests.filter(g => (filter === "All" || !!g.checkedIn === (filter === "Scanned")) &&
    (g.name + " " + g.reference).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <section className="door-summary">
      {events.length > 1
        ? <select aria-label="Event" value={event} disabled={camera || checking} onChange={e => {
            setRows(null); setEvent(e.target.value); setQuery(""); setFilter("All"); setResult(null);
          }}>{events.map(e => <option key={e.id} value={e.id}>{e.title} · {e.dates}</option>)}</select>
        : <h1>{active.title}</h1>}
      <p>{active.dates}</p>
      <div className="door-counts">
        <div><b>{rows ? arrived.length : "–"} <span>/ {rows ? guests.length : "–"}</span></b>QRs scanned</div>
        <div><b>{rows ? count(arrived) : "–"} <span>/ {rows ? count(guests) : "–"}</span></b>Guests inside</div>
      </div>
      <progress aria-label="Confirmed registrations scanned" value={arrived.length} max={guests.length || 1} />
    </section>
    <section className="door-scan">
      {camera ? <Camera scan={scan} close={close} /> : <>
        {result && <div role="status" className={"door-result " + result.status}>
          <strong>{{accepted:"Checked in",duplicate:"Already checked in",invalid:"Invalid or revoked pass",
            "wrong-event":"Pass for a different event",error:"Couldn’t confirm. Refresh the list and scan again."}[result.status]}</strong>
          {"name" in result && <>
            <div>{result.name} · {result.qty} {result.qty === 1 ? "guest" : "guests"}</div>
            <small>{result.reference} · {clock.format(new Date(result.checkedIn))} IST</small>
          </>}
        </div>}
        <button className="door-start" disabled={checking} onClick={() => { setResult(null); setCamera(true); }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M2 12h20"/>
          </svg>
          {checking ? "Checking pass…" : result ? "Scan next QR" : "Scan entry QR"}
        </button>
        {!result && <small>One scan checks in everyone on the pass.</small>}
      </>}
    </section>
    <section className="door-list">
      <div><h2>Guest list</h2><button onClick={reload}>Refresh</button></div>
      {offline && <p role="alert">List may be out of date. Check your connection.</p>}
      <input type="search" aria-label="Search confirmed guests" placeholder="Search name or booking reference" value={query} onChange={e=>setQuery(e.target.value)} />
      <nav aria-label="Guest status">{["All","Waiting","Scanned"].map(f=>
        <button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</nav>
      {shown.length ? <ul>{shown.map(g =>
        <li key={g.reference} className={g.checkedIn ? "arrived" : ""}>
          <div><strong>{g.name}</strong><small>{g.reference} · {g.tier} · {g.qty} {g.qty === 1 ? "guest" : "guests"}</small></div>
          <span>{g.checkedIn ? "✓ " + clock.format(new Date(g.checkedIn)) : "Waiting"}</span>
        </li>
      )}</ul> : <p>{!rows ? "Loading guest list…" : guests.length ? "No matching guests." : "No confirmed registrations yet."}</p>}
    </section>
  </>;
}
