
"use client";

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
            <Link href={roadOnly ? "/under-construction" : "/events"} aria-current={!roadOnly && path.startsWith("/events") ? "page" : undefined}>
              Events
            </Link>
            <Link href={roadOnly ? "/under-construction" : "/#archive"}>Past nights</Link>
            <Link href={roadOnly ? "/under-construction" : "/#people"}>People</Link>
            <Link href={roadOnly ? "/under-construction" : "/#work-with-us"}>Work with us</Link>
          </nav>
        </div>
        <Link className="nav-logo" href={roadOnly ? "/events/one-for-the-road" : "/"} aria-label="FREKVNCY home">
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
