import TripChat from "@/components/TripChat";
import { bookingInfo, channel, chat, enquiry, itinerary } from "@/lib/trip";
import { redirect } from "next/navigation";
import { roadOnly, roadSlug, holdingPath, previewOnly } from "@/lib/launch";
import { photos } from "@/lib/photos";
import EventAlbum from "@/components/EventAlbum";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Checkout, { type PublicTier } from "@/components/Checkout";
import ParallaxImg from "@/components/ParallaxImg";
import Roll from "@/components/Roll";
import CloudVeil from "@/components/CloudVeil";
import ChromeTitle from "@/components/ChromeTitle";
import FireCircle from "@/components/FireCircle";
import PosterHero from "@/components/PosterHero";
import RoadReveals from "@/components/RoadReveals";
import MidnightToast from "@/components/MidnightToast";
import RouteStory from "@/components/RouteStory";
import { eventImage, media } from "@/content/media";
import { getEventBySlug, isUpcoming, stateLabel, tierViews } from "@/lib/events";
import { dateRange, inr, site } from "@/lib/format";

import { RIDE, ROUTE_MAPS_URL } from "@/lib/route";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const {slug} = await params;
  if (roadOnly && slug !== roadSlug) return { robots: { index: false } };
  const e = await getEventBySlug(slug);
  if (!e) return {};
  return { title: e.title, description: e.summary, openGraph: { images: [e.cover_image || "/brand/og.png"] } };
}

export default async function EventPage({ params }: Props) {
  const {slug} = await params;
  if (roadOnly && slug !== roadSlug) redirect(holdingPath);
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const upcoming = isUpcoming(event);
  const [tiers, pics] = await Promise.all([event.ticketing ? tierViews(event.id) : [], photos()]);
  const onSale = tiers.filter((t) => t.state === "on_sale");
  const from = onSale.length ? Math.min(...onSale.map((t) => t.price)) : null;
  const d = event.details;
  if (!upcoming && d.showAlbum && d.album?.length) {
    return <section className="wrap past-gallery">
      <Link className="smallcaps" href="/events">← All events</Link>
      <h1>{event.title}</h1>
      <p className="dim">{dateRange(event.starts_on,event.ends_on)} · {event.city}</p>
      <EventAlbum pictures={d.album} title={event.title}/>
      <a className="btn" href={site.instagram} target="_blank" rel="noopener noreferrer">See more on Instagram ↗</a>
    </section>;
  }

  const trip = event.layout === "expedition";
  const road = event.slug === "one-for-the-road";
  const info = road && upcoming ? bookingInfo(tiers) : null;
  const faq = new Map((d.faq ?? []).map(({ q, a }) => [q, a]));
  info?.answers.forEach((answer, question) => faq.set(question, answer));
  const pub: PublicTier[] = tiers
    .filter((t) => t.state !== "paused")
    .map((t) => ({ id: t.id, name: t.name, description: t.description, price: t.price, state: t.state, label: stateLabel(t), remaining: t.remaining, max: t.max_per_booking }));
  const description = event.description || event.summary;
  const tripLead = description.match(/^(.+?[.!?])\s+(.+?[.!?])(?:\s+(.*))?$/s);
  const passLink = upcoming && event.ticketing ? (
    <a className="btn" href="#passes">
      <Roll>{from ? `Passes from ${inr(from)}` : "Passes"}</Roll>
    </a>
  ) : !upcoming ? (
    <span className="pill" style={{ marginTop: 30 }}>In the archive</span>
  ) : null;

  return (
    <>
      {road && chat && <TripChat />}
      {trip && <link rel="preload" as="image" href={event.cover_image || media.busRoad} fetchPriority="high" />}
      {trip && <link rel="preload" as="image" href={pics["trip-burgundy-room"]} />}
      {road && <RoadReveals />}
      {trip && <CloudVeil background={pics["trip-burgundy-room"]} />}
      {trip ? (
        <section className="poster trip-poster" data-road={road || undefined} style={{"--road-cover":`url("${event.cover_image || media.busRoad}")`} as React.CSSProperties}>
          <div className="wrap trip-poster-layout">
            <div className="trip-lettering">
              <ChromeTitle title={event.title} showStar={false} />
              <p>{event.tagline}</p>
            </div>
            <div className="trip-poster-details">
              <div className="trip-poster-meta">
                <span>Lucknow <b aria-label="to">→</b> Bhimtal</span>
                <span>{dateRange(event.starts_on, event.ends_on)}</span>
              </div>
              <div className="trip-fare">
                {upcoming && from ? <><span>From <strong>{inr(from)}</strong></span><a className="btn" href="#passes">Get your pass ↗</a></> : passLink}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <PosterHero image={eventImage(event.slug, event.cover_image)} alt={event.title}>
          <span className="pill">
            {dateRange(event.starts_on, event.ends_on)} <i /> {event.venue || event.city}
          </span>
          <ChromeTitle title={event.title} />
          <p className="caps">{event.tagline}</p>
          {passLink}
        </PosterHero>
      )}

      {trip ? (
        <section className="sec trip-story">
          <div className="wrap trip-story-layout">
            <div className="trip-story-copy">
              {tripLead ? (
                <>
                  <p>{tripLead[1]}</p>
                  <h2>{tripLead[2]}</h2>
                </>
              ) : (
                <h2>{description}</h2>
              )}
            </div>
            <div className="trip-story-photos">
              <figure>
                <img src={pics["trip-departure"]} alt="Friends settling in for the overnight drive from Lucknow" width="780" height="1170" loading="eager" />
                <figcaption>Leaving Lucknow · 30 Dec night</figcaption>
              </figure>
              <figure>
                <img src={pics["trip-kumaon"]} alt="A winding road through the Kumaon hills seen from the passenger seat" width="1200" height="800" loading="eager" />
                <figcaption>Into the Kumaon hills</figcaption>
              </figure>
              <figure>
                <img src={pics["trip-villa-night"]} alt="Friends with sparklers outside a villa at night" width="780" height="1170" loading="eager" />
                <figcaption>New Year’s Eve at the villa</figcaption>
              </figure>
              <figure>
                <img src={pics["nye-dawn"]} alt="Morning chai above Bhimtal lake" loading="eager" />
                <figcaption>First light on the lake</figcaption>
              </figure>
            </div>
          </div>
          <div className="wrap trip-story-summary">
            <img src={pics["bus-inside"]} alt="Inside the traveller" loading="eager" fetchPriority="low" />
            <div>
            {tripLead?.[3] && <p className="lede">{tripLead[3]}</p>}
            <ul className="includes">
              {road ? <>
                <li>Force Urbania <span>Lucknow ↔ Bhimtal</span></li>
                <li>Departure <span>30 Dec at night from Lucknow</span></li>
                <li>Return <span>1 Jan around noon from Bhimtal</span></li>
                <li>Villa &amp; bonfire <span>{d.stayName}</span></li>
                <li>Meals <span>Veg or non-veg preference at checkout. Contact us for the meal plan.</span></li>
              </> : <>
                <li>Road trip <span>Lucknow to Bhimtal and back</span></li>
                <li>Two nights <span>{d.stayName || "A villa in Bhimtal"}</span></li>
              </>}
              <li>Live DJ set <span>On the road</span></li>
              <li>House party <span>New Year&apos;s Eve, at the villa</span></li>
              <li>Distance <span>About 380 km each way</span></li>
            </ul>
            </div>
          </div>
        </section>
      ) : (
        <section className="sec">
          <div className="wrap intro">
            <p className="display">{description}</p>
            <ul className="includes">
              <li>When <span>{dateRange(event.starts_on, event.ends_on)}</span></li>
              {event.time_label && <li>Time <span>{event.time_label}</span></li>}
              <li>Where <span>{event.venue || event.city}</span></li>
              <li>What <span>{event.kind}</span></li>
            </ul>
          </div>
        </section>
      )}

      {trip && (
        <>
          <RouteStory stops={RIDE} atlas={pics["trip-atlas"]} />
          <div className="wrap" style={{ padding: "28px 0 0" }}>
            <p className="dim" style={{ fontSize: "0.92rem" }}>
              The illustrated route and distances are approximate.{" "}
              <a className="ul" href={ROUTE_MAPS_URL} target="_blank" rel="noopener noreferrer">
                Open the route in Google Maps
              </a>
            </p>
          </div>
        </>
      )}

      {d.itinerary && d.itinerary.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <h2 style={{ marginBottom: 40 }}>Day by day</h2>
            <ol className="days">
              {d.itinerary.map((day, index) => (
                <li key={day.date} tabIndex={road ? 0 : undefined}>
                  <span className="d">{day.date}</span>
                  <div>
                    <h3>{day.title}</h3>
                    <span className="dim">{day.place}</span>
                  </div>
                  <p>{road && itinerary[index] ? itinerary[index] : day.body}</p>
                  {road && <img className="day-preview" loading="eager" fetchPriority="low" alt="" src={pics[["trip-kumaon", "trip-celebration", "nye-dawn"][index]] || media.busRoad} />}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {trip && (
        <FireCircle images={pics}>
          <span className="pill">31 Dec, at the villa</span>
          <h2>Fire&apos;s on till sunrise</h2>
          <p>Paneer on sticks, chai in kulhads and a countdown under the pines.</p>
        </FireCircle>
      )}

      {road && <MidnightToast image={pics["trip-winter-toast"]} />}

      {trip && (
        <section className="sec night">
          <div className="wrap night-head">
            <h2>How the night goes</h2>
            <p>From the last sparkler on the lawn to the first chai by the lake.</p>
          </div>
          <div className="wrap night-strip">
            <figure>
              <ParallaxImg className="night-img" src={pics["nye-sparklers"]} alt="Friends in winter jackets holding sparklers on the villa lawn" />
              <figcaption>
                <span className="tiny">31 Dec, 11:40 pm</span>
                Sparklers on the lawn
              </figcaption>
            </figure>
            <figure>
              <ParallaxImg className="night-img" src={pics["nye-toast"]} alt="Three hands in knit sleeves clinking champagne flutes" />
              <figcaption>
                <span className="tiny">Midnight</span>
                Hello, 2027
              </figcaption>
            </figure>
            <figure>
              <ParallaxImg className="night-img" src={pics["nye-dawn"]} alt="A kulhad of chai above Bhimtal lake in the morning mist" />
              <figcaption>
                <span className="tiny">1 Jan, 7:10 am</span>
                Chai by the lake
              </figcaption>
            </figure>
          </div>
        </section>
      )}

      {d.gallery && d.gallery.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 20, flexWrap: "wrap", marginBottom: 40 }}>
              <h2>{trip ? "Where we stay" : "Venue photos"}</h2>
              {trip && <p className="dim" style={{ maxWidth: "36ch" }}>
                {d.stayName}, in the forest above the valley, with space outside for the fire.
              </p>}
            </div>
            <div className={trip && d.gallery.length===3 ? "stay trip-villa-gallery" : "event-album"}>
              {d.gallery.map((g) => (
                <figure key={g.src}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.src} alt={g.alt} loading="eager" fetchPriority="low" />
                  {g.caption && <figcaption className="smallcaps">{g.caption}</figcaption>}
                </figure>
              ))}
            </div>
            <p className="dim" style={{ fontSize: "0.9rem", marginTop: 22 }}>
              {d.stayNote}{" "}
              {d.stayUrl && (
                <a className="ul" href={d.stayUrl} target="_blank" rel="noopener noreferrer">
                  View the listing
                </a>
              )}
            </p>
          </div>
        </section>
      )}

      {trip && d.lineup && (
        <section className="sec">
          <div className={road ? "wrap dj road-dj" : "wrap dj"}>
            {road ? (
              <div className="dj-sleeve">
                <div className="dj-vinyl" aria-hidden="true" />
                <img className="dj-photo" src={pics.founder} alt="Mugdha Roy" loading="eager" fetchPriority="low" />
              </div>
            ) : <img className="dj-photo" src={pics.founder} alt="Mugdha Roy" style={{ justifySelf: "center" }} />}
            <div className="dj-copy" style={road ? undefined : { display: "grid", gap: 22 }}>
              {road && <p className="smallcaps">
                <span className="dj-bars" aria-hidden="true">
                  {[12, 21, 14, 26, 17, 12, 19, 10].map((height,i) =>
                    <i key={i} style={{ height, animationDelay: `-${i*.17}s`, animationDuration: `${.54+i*.047}s` }} />)}
                </span>
                Mugdha Roy &nbsp; / &nbsp; Live set
              </p>}
              <h2>A DJ in the bus</h2>
              <p className="lede">
                Mugdha plays a live set on the way up, so the ride is the first party. Then she closes 2026 at the villa on New Year&apos;s Eve.
              </p>
            </div>
          </div>
        </section>
      )}

      {road && <section className="wrap trip-safety" id="safety">
        <h2>Safety &amp; host</h2>
        <div>
          <article><h3>Meet Mugdha</h3><p>FREKVNCY founder Mugdha Roy hosts the trip. Coming solo? Meet the group on WhatsApp before we leave Lucknow.</p></article>
          <article><h3>Before boarding</h3><p>We review your social profile and verify your government photo ID on WhatsApp. Bring the same original ID for the in-person check before boarding. We have zero tolerance for harassment. Speak to the host if you feel unsafe.</p></article>
          <article><h3>At the villa</h3><p>Chaaya Neer Villa in Nishola has warm bedding for winter. Join us by the bonfire under the pines on New Year’s Eve.</p></article>
        </div>
      </section>}

      {upcoming && event.ticketing ? (
        <section className="sec" id="passes">
          <div className="wrap passes">
            <div className="passes-intro">
              <h2>Get your pass</h2>
              <p className="lede">{info && <strong>21+ only. </strong>}Choose your passes, pay by UPI and submit your payer UPI ID and 12-digit UTR. We’ll send your entry QR on WhatsApp after full payment, profile and ID checks.</p>
              {info ? <>
                <p className="dim">{info.prices}</p>
                <p>Pay the full amount after discounts at checkout.</p>
              </> : trip && (
                <p className="dim">
                  Early bird passes are {inr(tiers.find((t) => t.sort === 0)?.price ?? 6999)} until they run out. After that, passes are{" "}
                  {inr(tiers.find((t) => t.sort === 1)?.price ?? 7999)}.
                </p>
              )}
              {(road || chat) && <a className="btn small" href={enquiry} target="_blank" rel="noopener noreferrer">Ask us on {channel} ↗</a>}
              <p className="dim" style={{ fontSize: "0.92rem" }}>
                {chat && <>WhatsApp <a className="ul" href={chat} target="_blank" rel="noopener noreferrer">{site.whatsapp}</a> or </>}{chat ? "email" : "Email"} us at <a className="ul" href={`mailto:${site.email}`}>{site.email}</a>.
              </p>
            </div>
            {previewOnly ? (
              <div className="closed">
                <p>Online booking is coming soon. Contact the team for passes.</p>
                <a className="btn" href={`mailto:${site.email}?subject=${encodeURIComponent(event.title + " passes")}`}>Email the team ↗</a>
              </div>
            ) : pub.length ? <Checkout eventSlug={event.slug} tiers={pub} /> : <div className="closed">Passes will be announced soon.</div>}
          </div>
        </section>
      ) : !upcoming ? (
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="wrap center" style={{ display: "grid", gap: 24, justifyItems: "center" }}>
            <p className="lede">
              This night has happened. The photos and stories are on{" "}
              <a className="ul" href={site.instagram} target="_blank" rel="noopener noreferrer">
                our Instagram
              </a>
              .
            </p>
            <Link className="btn" href="/events">
              <Roll>See what&apos;s next</Roll>
            </Link>
          </div>
        </section>
      ) : null}

      {faq.size > 0 && (
        <section className="sec">
          <div className="wrap">
            <h2 style={{ marginBottom: 40 }}>Before you pack</h2>
            <div className="faq">
              {Array.from(faq, ([question, answer]) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
            {info && <p><Link href="/privacy-policy" className="ul">Read the full refund and privacy policy ↗</Link></p>}
          </div>
        </section>
      )}
    </>
  );
}
