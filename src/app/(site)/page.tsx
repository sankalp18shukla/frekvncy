import { redirect } from "next/navigation";
import { roadOnly, roadPath } from "@/lib/launch";
import {photos} from "@/lib/photos";
import Link from "next/link";
import Archive from "@/components/Archive";
import HomeHero from "@/components/HomeHero";
import Frames from "@/components/Frames";
import CocoaOrbit from "@/components/CocoaOrbit";
import ParallaxImg from "@/components/ParallaxImg";
import Roll from "@/components/Roll";
import { eventImage, media } from "@/content/media";
import { isUpcoming, listEvents, tierViews } from "@/lib/events";
import { dateRange, inr, site } from "@/lib/format";

export const dynamic = "force-dynamic";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (d: string) => `${Number(d.slice(8, 10))} ${SHORT[Number(d.slice(5, 7)) - 1]}`;

function reelEmbed(url: string) {
  const m = url.match(/instagram\.com\/(reel|p)\/([^/?#]+)/);
  return m ? `https://www.instagram.com/${m[1]}/${m[2]}/embed` : null;
}

export default async function Home() {
  if (roadOnly) redirect(roadPath);
  const [events,pics] = await Promise.all([listEvents(),photos()]);
  const upcoming = events.filter(isUpcoming).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  const past = events.filter((e) => !isUpcoming(e));
  const featured = upcoming.find((e) => e.ticketing) ?? upcoming[0] ?? null;
  const tiers = featured?.ticketing ? await tierViews(featured.id) : [];
  const open = tiers.filter((t) => t.state === "on_sale" || t.state === "waiting");
  const from = open.length ? Math.min(...open.map((t) => t.price)) : null;
  const reels = media.instagramReels.map(reelEmbed).filter(Boolean) as string[];

  return (
    <>
      <HomeHero
        image={pics.balcony}
        next={
          featured
            ? {
                title: featured.title,
                href: `/events/${featured.slug}`,
                route: `${featured.layout === "expedition" ? "Lucknow to Bhimtal" : featured.venue || featured.city}, ${dateRange(featured.starts_on, featured.ends_on)}`,
                from: from ? inr(from) : null,
              }
            : null
        }
      />

      <section className="sec toast" id="about">
        <div className="wrap toast-copy">
          <div>
            <h2>Come alone.</h2>
            <p className="lede">Most people do. Every night is small on purpose, so by the end of it you know half the room.</p>
          </div>
          <div>
            <h2>Stay for the music.</h2>
            <p className="lede">House, techno and disco from DJs who read the room, in places where you can still hear each other talk.</p>
          </div>
        </div>
        <CocoaOrbit image={pics.glass} text="Open up ✦ Enjoy the night ✦ Meet people on your frequency ✦ " second="Cheers ✦ to the strangers ✦ who become friends ✦ " />
      </section>

      {featured && (
        <section className="sec">
          <div className="wrap next">
            <div className="duo">
              <ParallaxImg className="ph-frame duo-a" src={eventImage(featured.slug, featured.cover_image)} alt="The tempo traveller on the road to Bhimtal" />
              {featured.layout === "expedition" && <ParallaxImg className="ph-frame duo-b" src={pics.interior} alt="Friends laughing inside the tempo traveller" />}
              <span className="duo-tag smallcaps">{featured.layout === "expedition" ? "Bhimtal, Kumaon" : featured.venue}</span>
            </div>
            <div className="next-copy">
              <span className="smallcaps dim">Coming up</span>
              <h2>{featured.title}</h2>
              <p className="lede">{featured.summary}</p>
              <dl className="facts">
                <dt>When</dt>
                <dd>{dateRange(featured.starts_on, featured.ends_on)}</dd>
                <dt>Where</dt>
                <dd>{featured.layout === "expedition" ? "Lucknow to Bhimtal, and back" : featured.venue}</dd>
                {from && (
                  <>
                    <dt>Passes</dt>
                    <dd>From {inr(from)}</dd>
                  </>
                )}
              </dl>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                {featured.ticketing ? (
                  <Link className="btn" href={`/events/${featured.slug}#passes`}>
                    <Roll>Get your pass</Roll>
                  </Link>
                ) : null}
                <Link className="btn line" href={`/events/${featured.slug}`}>
                  <Roll>See the plan</Roll>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="sec" id="archive" style={{ paddingTop: featured ? 0 : undefined }}>
        <div className="wrap">
          <div className="sec-head">
            <span className="smallcaps dim">Hover a night</span>
            <h2>{upcoming.filter((e) => e.id !== featured?.id).length ? "Every night" : "Past nights"}</h2>
          </div>
          <Archive
            items={[...upcoming.filter((e) => e.id !== featured?.id), ...past].map((e) => ({
              slug: e.slug,
              title: e.title,
              when: short(e.starts_on),
              kind: e.kind,
              image: eventImage(e.slug, e.cover_image),
              upcoming: isUpcoming(e),
            }))}
          />
        </div>
      </section>

      <Frames frames={media.frames.map((fr,i)=>({...fr,src:pics["frame"+i]}))} title="From the nights" note="A few moments from the floor, the fire and the hours in between. The rest is on Instagram." />

      {reels.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <h2 style={{ marginBottom: 36 }}>On the gram</h2>
            <div className="reels">
              {reels.map((r) => (
                <iframe key={r} src={r} title="Instagram reel" loading="lazy" allowFullScreen />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="sec" id="people">
        <div className="wrap founder">
          <div className="founder-photo">
            <ParallaxImg className="ph-frame" src={pics.founder} alt="Mugdha Roy, founder of FREKVNCY" style={{ objectPosition: "45% 30%" }} />
            <span className="founder-cap smallcaps">Mugdha Roy, founder</span>
          </div>
          <div>
            <blockquote>&ldquo;I wanted a place where you walk in a stranger and leave with stories.&rdquo;</blockquote>
            <p className="lede">
              Mugdha Roy started FREKVNCY in Lucknow as a different kind of night out: built around the people in the room, not the venue. She&apos;s the
              founder, the community director and, most nights, the DJ.
            </p>
            <ul className="crew" aria-label="The team">
              <li><b>Mugdha</b><span>founder, DJ</span></li>
              <li><b>Aditya</b><span>marketing</span></li>
              <li><b>Arjun</b><span>operations</span></li>
              <li><b>Shafaz</b><span>video</span></li>
            </ul>
          </div>
        </div>
        {["aditya","arjun","shafaz"].some(key=>pics[key]) && (
          <div className="wrap team-photos">
            {[["founder","Mugdha","Founder & DJ"],["aditya","Aditya","Marketing"],["arjun","Arjun","Operations"],["shafaz","Shafaz","Video"]].map(([key,name,role])=>
              pics[key] && <figure key={key}>
                <img loading="lazy" src={pics[key]} alt={name}/>
                <figcaption>{name} <span>{role}</span></figcaption>
              </figure>)}
          </div>
        )}
      </section>

      <section className="sec" id="work-with-us">
        <div className="wrap collab">
          <div style={{ display: "grid", gap: 26, justifyItems: "start" }}>
            <h2>Make the next one with us</h2>
            <p className="lede">Brands, venues, DJs and anyone with an idea for a night. Tell us what you have in mind.</p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <a className="btn" href={`mailto:${site.email}?subject=${encodeURIComponent("Working with FREKVNCY")}`}>
                <Roll>Email the team</Roll>
              </a>
              <a className="btn line" href={site.instagram} target="_blank" rel="noopener noreferrer">
                <Roll>DM on Instagram</Roll>
              </a>
            </div>
          </div>
          <ul>
            <li>Brand collaborations</li>
            <li>Sponsorships</li>
            <li>DJs and performers</li>
            <li>Venues and hosts</li>
          </ul>
        </div>
      </section>
    </>
  );
}
