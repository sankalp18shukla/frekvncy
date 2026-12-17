"use client";

import Link from "next/link";
import { useRef } from "react";
import HeroFx from "./HeroFx";
import Roll from "./Roll";
import { useScrollProgress } from "./useScrollProgress";

type Next = { title: string; href: string; route: string; from: string | null } | null;

export default function HomeHero({ next, image }: { next: Next; image: string }) {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, "out");
  return (
    <section className="hero" ref={ref}>
      <div className="hero-photo">
        <img src={image} fetchPriority="high" alt="A winter toast above the hills at dusk" />
        <HeroFx />
      </div>
      <div className="hero-card">
        <h1 className="hero-title">
          <span>Find your</span>{" "}
          <strong>Frequency</strong>
        </h1>
        <p className="smallcaps">Offline in Lucknow</p>
        <div className="hero-ctas">
          {next && <Link className="btn" href={`${next.href}#passes`}>
            <Roll>{next.from ? `Passes from ${next.from}` : "Get passes"}</Roll>
          </Link>}
          <Link className="btn line" href="/events"><Roll>All events</Roll></Link>
        </div>
      </div>
      {next && <Link className="hero-next" href={next.href}>
        <span className="smallcaps">Up next</span>
        <strong>{next.title} ↗</strong>
        <span>{next.route}</span>
      </Link>}
    </section>
  );
}
