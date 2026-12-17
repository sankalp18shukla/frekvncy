import { redirect } from "next/navigation";
import { roadOnly, holdingPath } from "@/lib/launch";
import type { Metadata } from "next";
import Archive from "@/components/Archive";
import { eventImage } from "@/content/media";
import { isUpcoming, listEvents } from "@/lib/events";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Events" };

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (d: string) => `${Number(d.slice(8, 10))} ${SHORT[Number(d.slice(5, 7)) - 1]} ${d.slice(2, 4)}`;

export default async function EventsPage() {
  if (roadOnly) redirect(holdingPath);
  const events = await listEvents();
  const upcoming = events.filter(isUpcoming).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  const past = events.filter((e) => !isUpcoming(e));
  const item = (e: (typeof events)[number]) => ({
    slug: e.slug,
    title: e.title,
    when: short(e.starts_on),
    kind: e.kind,
    image: eventImage(e.slug, e.cover_image),
    upcoming: isUpcoming(e),
  });
  return (
    <>
      <header className="page-head wrap">
        <span className="pill">Lucknow and beyond</span>
        <h1>Events</h1>
      </header>
      <section className="sec" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <h2 style={{ marginBottom: 30, fontSize: "clamp(2.4rem,5vw,4rem)" }}>Coming up</h2>
          {upcoming.length ? <Archive items={upcoming.map(item)} /> : <div className="closed">Nothing announced yet. Follow us on Instagram to hear first.</div>}
          <h2 style={{ margin: "90px 0 30px", fontSize: "clamp(2.4rem,5vw,4rem)" }}>Past nights</h2>
          <Archive items={past.map(item)} />
        </div>
      </section>
    </>
  );
}
