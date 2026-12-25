import { roadPath, sleighSlug } from "@/lib/launch";
import s from "./OtherEvent.module.css";

const previews = {
  road: {
    href: roadPath, title: "One for the Road", date: "30 Dec 2026 – 1 Jan 2027",
    copy: "Ride from Lucknow to Bhimtal for a New Year’s Eve bonfire in the hills.",
    image: "/media/bus-road.webp", action: "Explore the trip",
  },
  christmas: {
    href: "/events/" + sleighSlug, title: "Sleigh the Frequency", date: "25 Dec 2026 · 7 PM",
    copy: "Celebrate Christmas with Secret Santa, an open mic and a DJ set by Mugdha.",
    image: "/media/sleigh/disc.webp", action: "Explore the party",
  },
};

export function EventLink({ event }: { event: keyof typeof previews }) {
  const preview = previews[event];
  return <a className={s.link} href={preview.href} aria-label={preview.title}>
    <span>{preview.title}</span><span>{event === "road" ? "New Year" : "Christmas"}</span> ↗
  </a>;
}

export function EventCard({ event }: { event: keyof typeof previews }) {
  const preview = previews[event];
  return <aside className={s.more} aria-label="Another FREKVNCY event">
    <a href={preview.href} className={s.card + " " + s[event]}>
      <div className={s.art}><img loading="lazy" src={preview.image} alt="" /></div>
      <div className={s.copy}>
        <div className={s.date}>{event === "road" ? "Our next event" : "More from FREKVNCY"} <span>✦</span> {preview.date}</div>
        <strong>{preview.title}</strong>
        <div>{preview.copy}</div>
        <span className={s.action}>{preview.action} ↗</span>
      </div>
    </a>
  </aside>;
}
