import Link from "next/link";
import { isUpcoming, listEvents } from "@/lib/events";
import { dateRange } from "@/lib/format";
import EventForm from "./EventForm";
import Flash from "../Flash";

export default async function EventsAdmin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const events = await listEvents({ includeDrafts: true });
  return (
    <>
      <h1>Events and passes</h1>
      <p className="sub">Create past or upcoming events, manage galleries and set pass prices. Events move to Past nights after their last day in India.</p>
      <Flash sp={searchParams} />
      <details className="card add">
        <summary className="b">New event</summary>
        <EventForm />
      </details>
      <div className="card scroll">
        <table>
          <thead>
            <tr>
              <th>Event</th>
              <th>Dates</th>
              <th>Status</th>
              <th>Gallery</th><th>Passes</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td>
                  <Link href={`/admin/events/${e.id}`}>
                    <b>{e.title}</b>
                  </Link>
                  <div className="tiny">/events/{e.slug}</div>
                </td>
                <td>{dateRange(e.starts_on, e.ends_on)}</td>
                <td>
                  {!e.published ? <span className="pill off">hidden</span> : isUpcoming(e) ? <span className="pill on">upcoming</span> : <span className="pill">past</span>}
                </td>
                <td>{e.details.showAlbum ? e.details.album?.length+" photos" : "Off"}</td>
                <td>{e.ticketing ? "Selling" : <span className="muted">No</span>}</td>
                <td className="num">
                  <Link className="b light sm" href={`/admin/events/${e.id}`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </>
  );
}
