import { EventCard, EventLink } from "@/components/OtherEvent";
import type { Metadata, Viewport } from "next";
import Wordmark from "@/components/Wordmark";
import Registration from "./Registration";
import { partyOffers } from "@/lib/party-offers";
import { getEventBySlug, isUpcoming } from "@/lib/events";
import { previewOnly, roadPath, sleighSlug } from "@/lib/launch";
import { inr, site } from "@/lib/format";
import { notFound } from "next/navigation";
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
  ["Secret Santa", "Bring one wrapped gift and go home with a surprise. The exchange is optional."],
  ["Mugdha on deck", "Mugdha takes over the decks for a live DJ set. Bring your own drinks. Food and refreshments are included."],
  ["After dark", "If you opted into the after-party and overnight stay, check in with the hosts when you arrive."],
];
const questions = (soldOut: boolean) => [
  ["Where’s the party?", "The venue is private. Once the team has reviewed your registration and verified payment, you’ll receive the location on WhatsApp."],
  soldOut ? ["Can I still get a pass?", "All Christmas passes are sold out. If you already paid and are waiting for confirmation, message us on WhatsApp with your booking reference."] : ["How do I confirm my spot?", "Fill in your details below, then pay by UPI. Include your name and “STF Party” in the payment note. Send the screenshot on WhatsApp and return to enter your 12-digit UTR and refund UPI ID. The team confirms entry after review."],
  ["What’s included?", "Your pass includes food, refreshments, music and games. It’s BYOB. Secret Santa and the after-party are optional."],
  ["What if my registration isn’t approved?", "If your profile isn’t approved, you’ll receive a full refund within 24 hours to the UPI ID you provide in the form."],
  ["Can I cancel?", "Once confirmed, voluntary cancellations aren’t covered by the refund policy. Last-minute cancellations don’t qualify for a full refund and may carry a charge of up to 50% at the host’s discretion."],
];

export default async function Christmas() {
  const event = await getEventBySlug(sleighSlug);
  if (!event) notFound();
  const offers = !previewOnly && event.ticketing && isUpcoming(event) ? await partyOffers(event.id) : [];
  const price = offers.length ? Math.min(...offers.map(o=>o.price)) : null;
  const soldOut = price === null;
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
      <EventLink event="road" />
      {soldOut ? <span className={s.register}>Sold out</span> : <Register short />}
    </header>
    <section className={s.hero}>
      <div className={s.dj} aria-hidden="true" />
      <div className={s.glints} aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i}/>)}</div>
      <div className={s.bill}>
        <div className={s.eyebrow}>Christmas night · 2026</div>
        <h1><span className={s.sleigh}>Sleigh the</span>{" "}<span className={s.frequency}>Frequency</span></h1>
        <time dateTime="2026-12-25T19:00:00+05:30">Fri, 25 Dec <b>✦</b> 7 PM onwards</time>
        {soldOut ? (
          <div className={s.nextEvent}>
            <strong className={s.sold}>Sold out</strong>
            <a href={roadPath}><small>Next event</small> One for the Road ↗</a>
          </div>
        ) : (
          <div className={s.buy}>
            <Register/>
            <div><strong>{(offers.length > 1 ? "From " : "") + inr(price)}</strong><small>Food &amp; refreshments included</small></div>
          </div>
        )}
      </div>
    </section>
    <div className={s.tape} aria-hidden="true">{[0,1].map(n=><div key={n}>{["Secret Santa","Open mic","DJ Mugdha","BYOB","Music & games","After dark party"].map(item=><span key={item}>{item}</span>)}</div>)}</div>
    <section id="lineup" className={s.lineup}>
      <div><div className={s.kicker}>25.12.26 &nbsp; / &nbsp; 7 PM onwards</div>
        <h2>The lineup</h2>
        <div className={s.music} aria-hidden="true">
          <img className={s.disc} src="/media/sleigh/disc.webp" width="850" height="850" alt="" />
          <div className={s.cassette} />
        </div>
      </div>
      <ol>{tracks.map(([title,copy],i)=><li key={title}><span>0{i+1}</span><div><h3>{title}</h3><p>{copy}</p></div></li>)}</ol>
    </section>
    <section id="santa" className={s.santa}>
      <div className={s.gift} aria-hidden="true" />
      <div><div className={s.kicker}>Optional gift exchange</div><h2>Secret Santa</h2>
        <p>If you opted in, wrap one portable gift and leave your name off the tag. A little clue is fair game.</p>
        <p>Drop it at check-in. When it’s time, draw a mystery gift, unwrap it with everyone and guess your Santa.</p>
        {!soldOut && <a href="#passes">Join the exchange ↗</a>}
      </div>
    </section>
    <section className={s.info} id="info">
      <div><h2>Before you go</h2><a href={whatsapp} target="_blank" rel="noopener noreferrer">Ask us on WhatsApp ↗</a>
        <div className={s.mic} aria-hidden="true" />
      </div>
      <div>{questions(soldOut).map(([q,a])=><details key={q} id={q === "What if my registration isn’t approved?" ? "terms" : q === "Can I cancel?" ? "cancellation" : undefined}><summary>{q}</summary><p>{a}</p></details>)}</div>
    </section>
    {soldOut ? <section className={s.ticket} id="passes">
      <div className={s.soldNotice}>
        <div className={s.kicker}>Christmas night · 25 Dec</div>
        <h2>Sold out</h2>
        <p>All Christmas passes have been claimed. Thank you, Lucknow!</p>
        <p>Already booked? Keep your entry QR ready. Duo guests should arrive together.</p>
      </div>
    </section> : <section className={s.ticket} id="passes">
      <div><div className={s.kicker}>Fri 25 Dec &nbsp; ✦ &nbsp; 7 PM</div>
        <div className={s.bells} aria-hidden="true" />
        <h2>Get your pass</h2>
        <p>Food and refreshments included for every guest.</p>
        <p>Coming together? You’ll share one entry QR. Please arrive together.</p>
        <p>Venue shared on WhatsApp after confirmation.</p>
      </div>
      <Registration offers={offers} />
    </section>}
    <EventCard event="road" />
    <footer className={s.footer}><a className={s.brand} href="#top"><Wordmark /></a>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp · {site.whatsapp}</a>
    </footer>
  </main>;
}
