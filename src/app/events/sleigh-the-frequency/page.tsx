import type { Metadata, Viewport } from "next";
import Wordmark from "@/components/Wordmark";
import Registration from "./Registration";
import { getEventBySlug, isUpcoming, tierViews } from "@/lib/events";
import { previewOnly, sleighSlug } from "@/lib/launch";
import { inr, site } from "@/lib/format";
import { notFound } from "next/navigation";
import Link from "next/link";
import { whatsapp } from "@/lib/trip";
import s from "./sleigh.module.css";

export const dynamic = "force-dynamic";
const poster = "/media/sleigh/poster.webp";
const description = "Christmas night with FREKVNCY. Join Mugdha for a DJ set, Secret Santa and a gratitude open mic on Friday, 25 December 2026, from 7 PM. Food and refreshments included.";
export const metadata: Metadata = {
  title: "Sleigh the Frequency · Christmas Night",
  description,
  openGraph: { title: "Sleigh the Frequency", description, images: [poster] },
};
export const viewport: Viewport = { themeColor: "#ba110c" };

function Register({short = false}: {short?: boolean}) {
  return <a className={s.register} href="#passes">
    {short ? "Register" : "Get your pass"}<span aria-hidden="true">↗</span>
  </a>;
}

const tracks = [
  ["Who’s Your Santa?", "Take the mic for a minute and thank someone who made your year. You’re welcome to just listen, too."],
  ["Secret Santa", "Bring one wrapped gift and go home with a surprise. Join the exchange when you register, or skip it."],
  ["Mugdha on deck", "Mugdha takes over the decks for a live DJ set. Bring your own drinks. Food and refreshments are included."],
  ["After dark", "Staying for the late party and overnight stay? Choose yes on the form so the hosts can plan for you."],
];
const questions = [
  ["Where’s the party?", "The venue is private. Once the team has reviewed your registration and verified payment, you’ll receive the location on WhatsApp."],
  ["How do I confirm my spot?", "Fill in your details below, then pay by UPI. Include your name and “STF Party” in the payment note. Send the screenshot on WhatsApp and return to enter your 12-digit UTR and refund UPI ID. The team confirms entry after review."],
  ["What’s included?", "Your pass includes food, refreshments, music and games. It’s BYOB. The form also lets you opt into Secret Santa and the after-dark party and stay."],
  ["What if my registration isn’t approved?", "If your profile isn’t approved, you’ll receive a full refund within 24 hours to the UPI ID you provide in the form."],
  ["Can I cancel?", "Once confirmed, voluntary cancellations aren’t covered by the refund policy. Last-minute cancellations don’t qualify for a full refund and may carry a charge of up to 50% at the host’s discretion."],
];

function Record() {
  return <div className={s.disc} aria-hidden="true">
    <svg viewBox="0 0 300 300">
      <defs><path id="label" d="M150 150m-55 0a55 55 0 1 1 110 0a55 55 0 1 1-110 0"/></defs>
      <circle cx="150" cy="150" r="72" fill="#c31a0e" stroke="currentColor" strokeWidth="2"/>
      <text><textPath href="#label" textLength="344">FREKVNCY ✦ CHRISTMAS NIGHT ✦ </textPath></text>
      <path fill="currentColor" d="M150 111l6 30 21-17-17 21 29 5-29 5 17 21-21-17-6 30-6-30-21 17 17-21-29-5 29-5-17-21 21 17Z"/>
      <circle cx="150" cy="150" r="5" fill="#320805"/>
    </svg>
  </div>;
}

export default async function Christmas() {
  const event = await getEventBySlug(sleighSlug);
  if (!event) notFound();
  const tier = (await tierViews(event.id)).find(t=>t.id === "tier_sleigh");
  const available = !previewOnly && event.ticketing && isUpcoming(event) && tier?.state === "on_sale";
  const price = tier?.price ?? 1699;
  return <main className={s.page} id="top">
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        {/* Use the cream ink from the supplied two-colour banner over a continuous paper texture. */}
        <filter id="poster-ink" colorInterpolationFilters="sRGB">
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 .87  0 0 0 0 .74  0 1.45 0 0 -.145"/>
        </filter>
      </defs>
    </svg>
    <link rel="preload" href={poster} as="image" />
    <header className={s.nav}>
      <a className={s.brand} href="#top"><Wordmark /></a>
      <nav aria-label="Christmas event"><a href="#lineup">Lineup</a><a href="#santa">Secret Santa</a><a href="#info">FAQs</a></nav>
      <Register short />
    </header>
    <section className={s.hero}>
      <div className={s.dj} aria-hidden="true" />
      <div className={s.glints} aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i}/>)}</div>
      <div className={s.bill}>
        <div className={s.eyebrow}>Christmas night · 2026</div>
        <h1><span className={s.sleigh}>Sleigh the</span>{" "}<span className={s.frequency}>Frequency</span></h1>
        <time dateTime="2026-12-25T19:00:00+05:30">Fri, 25 Dec <b>✦</b> 7 PM onwards</time>
        <div className={s.buy}><Register/><div><strong>{inr(price)}</strong><small>Food &amp; refreshments included</small></div></div>
      </div>
    </section>
    <div className={s.tape} aria-hidden="true">{[0,1].map(n=><div key={n}>{["Secret Santa","Open mic","DJ Mugdha","BYOB","Music & games","After dark party"].map(item=><span key={item}>{item}</span>)}</div>)}</div>
    <section id="lineup" className={s.lineup}>
      <div><div className={s.kicker}>25.12.26 &nbsp; / &nbsp; 7 PM onwards</div>
        <h2>The lineup</h2><Record/>
      </div>
      <ol>{tracks.map(([title,copy],i)=><li key={title}><span>0{i+1}</span><div><h3>{title}</h3><p>{copy}</p></div></li>)}</ol>
    </section>
    <section id="santa" className={s.santa}>
      <div className={s.gift} aria-hidden="true">
        <svg viewBox="0 0 320 290" fill="none" stroke="currentColor" strokeWidth="6" strokeLinejoin="round">
          <path d="M47 129h226v133H47zM34 94h252v35H34zM132 94h56v168h-56z" fill="var(--paper)"/>
          <path d="M145 94C39 98 36 18 82 23Q120 23 160 94Q193 21 236 23C282 28 262 94 177 94M72 69Q74 29 143 92M244 69Q238 34 175 92"/>
          <path d="M146 94v168M174 94v168M160 94v168M62 247h57m83 0h56M62 144v84m196-84v84" strokeWidth="2"/>
          {[ [94,190],[226,190],[20,42],[296,64] ].map(([x,y])=><path key={x} transform={`translate(${x} ${y})`} fill="currentColor" stroke="none" d="M0-28L4-5 22 0 4 5 0 28-4 5-22 0-4-5Z"/>)}
        </svg>
      </div>
      <div><div className={s.kicker}>Optional gift exchange</div><h2>Secret Santa</h2>
        <p>Pick “Yes” on the form. Wrap one portable gift and leave your name off the tag. A little clue is fair game.</p>
        <p>Drop it at check-in. When it’s time, draw a mystery gift, unwrap it with everyone and guess your Santa.</p>
        <a href="#passes">Join the exchange ↗</a>
      </div>
    </section>
    <section className={s.info} id="info">
      <div><h2>Before you go</h2><a href={whatsapp} target="_blank" rel="noopener noreferrer">Ask us on WhatsApp ↗</a></div>
      <div>{questions.map(([q,a])=><details key={q} id={q === "What if my registration isn’t approved?" ? "terms" : undefined} open={q === "Can I cancel?" || q === "What if my registration isn’t approved?"}><summary>{q}</summary><p>{a}</p></details>)}</div>
    </section>
    <section className={s.ticket} id="passes">
      <div><div className={s.kicker}>Fri 25 Dec &nbsp; ✦ &nbsp; 7 PM</div>
        <h2>Get your pass</h2>
        <strong>{inr(price)}</strong>
        <p>One guest per registration. Food and refreshments included.</p>
        <p>Venue shared on WhatsApp after confirmation.</p>
      </div>
      {available ? <Registration price={price} /> : <p>Registration is closed.</p>}
    </section>
    <footer className={s.footer}><a className={s.brand} href="#top"><Wordmark /></a>
      <Link href="/events/one-for-the-road">One for the Road ↗</Link>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp · {site.whatsapp}</a>
    </footer>
  </main>;
}
