import Link from "next/link";
import { notFound } from "next/navigation";
import { isoToIstInput } from "@/lib/admin-data";
import { getEventById, tierViews } from "@/lib/events";
import { inr } from "@/lib/format";
import type { TierView } from "@/lib/types";
import { deleteEvent, deleteTier, saveTier } from "../../../actions";
import EventForm from "../EventForm";
import Flash from "../../Flash";

function TierForm({ eventId, t, nextSort }: { eventId: string; t?: TierView; nextSort: number }) {
  return (
    <form action={saveTier} className="grid">
      <input type="hidden" name="id" value={t?.id ?? ""} />
      <input type="hidden" name="event_id" value={eventId} />
      <div className="grid g4">
        <label className="f">
          Pass name
          <input name="name" defaultValue={t?.name} placeholder="Early bird" required />
        </label>
        <label className="f">
          {eventId === "ev_sleigh" ? "Total offer price (₹)" : "Price (₹)"}
          <input name="price" type="number" min={0} defaultValue={t?.price} required />
        </label>
        <label className="f">
          Passes available <small>total, including sold</small>
          <input name="quantity" type="number" min={0} defaultValue={t?.quantity === 2147483647 ? "" : t?.quantity} placeholder={eventId === "ev_sleigh" ? "Uncapped" : undefined} required={eventId !== "ev_sleigh"} />
        </label>
        <label className="f">
          {eventId === "ev_sleigh" ? "Guests included per offer" : "Max per booking"}
          <input name="max_per_booking" type="number" min={1} defaultValue={t?.max_per_booking ?? (eventId === "ev_sleigh" ? 1 : 4)} />
        </label>
      </div>
      <label className="f">
        Short description <small>shown under the pass name</small>
        <input name="description" defaultValue={t?.description} />
      </label>
      <div className="grid g4">
        <label className="f">
          Sale opens <small>India time, optional</small>
          <input name="sale_starts" type="datetime-local" defaultValue={isoToIstInput(t?.sale_starts ?? null)} />
        </label>
        <label className="f">
          Sale closes <small>optional</small>
          <input name="sale_ends" type="datetime-local" defaultValue={isoToIstInput(t?.sale_ends ?? null)} />
        </label>
        <label className="f">
          Order on page
          <input name="sort" type="number" defaultValue={t?.sort ?? nextSort} />
        </label>
        <div className="grid" style={{ gap: 6, alignContent: "end" }}>
          <label className="check">
            <input type="checkbox" name="active" defaultChecked={t ? Boolean(t.active) : true} /> On sale
          </label>
          <label className="check">
            <input type="checkbox" name="waits_for_previous" defaultChecked={Boolean(t?.waits_for_previous)} /> Opens when earlier passes are gone
          </label>
        </div>
      </div>
      <div className="actions">
        <button className="b" type="submit">
          {t ? "Save pass" : "Add pass"}
        </button>
      </div>
    </form>
  );
}

export default async function EditEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const e = await getEventById((await params).id);
  if (!e) notFound();
  const tiers = await tierViews(e.id);
  return (
    <>
      <div className="head">
        <div>
          <h1>{e.title}</h1>
          <p className="sub">
            <Link href={`/events/${e.slug}`} target="_blank">
              View page
            </Link>{" "}
            · <Link href={`/admin/bookings?event=${e.id}`}>Bookings</Link>
          </p>
        </div>
      </div>
      <Flash sp={searchParams} />

      <div className="card">
        <h2>Passes</h2>
        <p className="tiny" style={{ marginTop: -8, marginBottom: 16 }}>
          Remaining = available − paid − held. Held passes belong to guests who are paying; they return to sale when the hold ends. To raise or
          lower stock, change “Passes available”.
        </p>
        {!e.ticketing && (
          <p className="flash bad">This event isn&apos;t selling passes on the website. Tick “Sell passes on the website” below to switch it on.</p>
        )}
        {tiers.map((t) => (
          <div key={t.id} style={{ borderTop: "1px solid var(--line)", padding: "18px 0" }}>
            <div className="head" style={{ marginBottom: 12 }}>
              <b>
                {t.name}, {inr(t.price)}
              </b>
              <span className="tiny">
                <span className={`pill ${t.state === "on_sale" ? "on" : t.state === "sold_out" ? "off" : ""}`}>{t.state.replace("_", " ")}</span>{" "}
                {t.sold} paid, {t.held} held, {t.quantity === 2147483647 ? "uncapped" : <><b>{t.remaining} left</b> of {t.quantity}</>}
              </span>
            </div>
            <TierForm eventId={e.id} t={t} nextSort={t.sort} />
            <form action={deleteTier} style={{ marginTop: 8 }}>
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="event_id" value={e.id} />
              <button className="b danger sm" type="submit">
                Delete pass
              </button>
            </form>
          </div>
        ))}
        <details className="add" style={{ borderTop: "1px solid var(--line)", paddingTop: 18 }}>
          <summary className="b light">Add a pass type</summary>
          <TierForm eventId={e.id} nextSort={tiers.length} />
        </details>
      </div>

      <div className="card">
        <h2>Event details</h2>
        <EventForm e={e} />
      </div>
      <form action={deleteEvent}>
        <input type="hidden" name="id" value={e.id} />
        <button className="b danger" type="submit">
          Delete event
        </button>
      </form>
    </>
  );
}
