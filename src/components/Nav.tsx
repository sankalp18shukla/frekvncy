"use client";
import { channel, enquiry } from "@/lib/trip";
import { roadPath } from "@/lib/launch";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Roll from "./Roll";
import Wordmark from "./Wordmark";

export default function Nav({ cta, roadOnly }: { roadOnly: boolean; cta: { href: string; label: string } | null }) {
  const [solid, setSolid] = useState(false);
  const [hide, setHide] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setSolid(y > 60);
      setHide(y > 400 && y > last + 2);
      if (y < last - 2) setHide(false);
      last = y;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);

  return (
    <header className={`nav${solid || open ? " solid" : ""}${hide && !open ? " hide" : ""}`}>
      <div className="wrap nav-in">
        <div className="nav-left">
          <button className="nav-toggle" type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? "Close" : "Menu"}
          </button>
          <nav onClick={() => setOpen(false)} className={`nav-links${open ? " open" : ""}`} aria-label="Main">
            {roadOnly ? <>
              <a href={roadPath + "#the-ride"}>The ride</a>
              <a href={roadPath + "#safety"}>Safety &amp; host</a>
              <a href={roadPath + "#passes"}>Passes</a>
              <a href={enquiry} target="_blank" rel="noopener noreferrer">{channel}</a>
            </> : <>
              <Link href="/events" aria-current={path.startsWith("/events") ? "page" : undefined}>Events</Link>
              <Link href="/#archive">Past nights</Link>
              <Link href="/#people">People</Link>
              <Link href="/#work-with-us">Work with us</Link>
            </>}
          </nav>
        </div>
        <Link className="nav-logo" href={roadOnly ? roadPath : "/"} aria-label="FREKVNCY home">
          <Wordmark />
        </Link>
        <div className="nav-right">
          {cta && (
            <Link className="btn small" href={cta.href}>
              <Roll>{cta.label}</Roll>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
