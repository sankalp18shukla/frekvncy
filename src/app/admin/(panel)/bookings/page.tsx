import { requireAdmin } from "@/lib/auth";
import { ticketOrigin } from "@/lib/ticket";
import Link from "next/link";
import { bookingState, listBookings } from "@/lib/admin-data";
import { q } from "@/lib/db";
import { listEvents } from "@/lib/events";
import { dateTime, inr } from "@/lib/format";
import type { TierRow } from "@/lib/types";
import { addOfflineBooking, bookingAction } from "../../actions";
import Flash from "../Flash";

export default async function BookingsAdmin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const filters = { event: sp.event || "", status: sp.status || "", q: (sp.q || "").trim() };
  const [rows, events, tiers] = await Promise.all([
    listBookings(filters),
    listEvents({ includeDrafts: true }),
    q<TierRow & { event_title: string }>(`SELECT t.*, e.title AS event_title FROM tiers t JOIN events e ON e.id = t.event_id ORDER BY e.starts_on DESC, t.sort`),
  ]);
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const backTo = `/admin/bookings${qs ? "?" + qs : ""}`;
  const paid = rows.filter((r) => r.status === "paid");

  return (
    <>
      <div className="head">
        <div>
          <h1>Bookings</h1>
          <p className="sub">
            {rows.length} shown, {paid.reduce((s, r) => s + r.qty, 0)} paid passes, {inr(paid.reduce((s, r) => s + r.total, 0))} collected.
          </p>
        </div>
        <a className="b light" href={`/api/admin/export${qs ? "?" + qs : ""}`}>
          Download CSV
        </a>
      </div>
      <Flash sp={searchParams} />

      <form className="card row" method="get">
        <label className="f" style={{ minWidth: 200, flex: 1 }}>
          Event
          <select name="event" defaultValue={filters.event}>
            <option value="">All events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </label>
        <label className="f" style={{ minWidth: 160 }}>
          Status
          <select name="status" defaultValue={filters.status}>
            <option value="">Any</option>
            <option value="paid">Paid</option>
            <option value="pending">Waiting for payment</option>
            <option value="expired">Hold ended</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className="f" style={{ minWidth: 220, flex: 2 }}>
          Search
          <input name="q" defaultValue={filters.q} placeholder="Name, email, phone, reference or code" />
        </label>
        <button className="b" type="submit">
          Filter
        </button>
        {qs && (
          <Link className="b light" href="/admin/bookings">
            Clear
          </Link>
        )}
      </form>

      <div className="card scroll">
        {rows.length ? (
          <table>
            <thead>
              <tr>
                <th>Guest</th>
                <th>Pass</th>
                <th>Code</th>
                <th className="num">Amount</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const st = bookingState(b);
                return (
                  <tr key={b.id}>
                    <td>
                      <b>{b.name}</b> <span className="tiny">{b.ref.slice(0, 12)}</span>
                      <div className="tiny">
                        <a href={`mailto:${b.email}`}>{b.email}</a>, <a href={`tel:${b.phone}`}>{b.phone}</a>
                        {b.instagram && (
                          <>
                            , <a href={`https://instagram.com/${b.instagram}`} target="_blank" rel="noopener noreferrer">@{b.instagram}</a>
                          </>
                        )}
                      </div>
                      {b.notes && <div className="tiny">“{b.notes}”</div>}
                    </td>
                    <td>
                      {b.tier_name} × {b.qty}
                      <div className="tiny">{b.event_title}</div>
                    </td>
                    <td>{b.coupon_code ? <b>{b.coupon_code}</b> : <span className="muted">No offer</span>}</td>
                    <td className="num">
                      {inr(b.total)}
                      {b.discount > 0 && <div className="tiny">−{inr(b.discount)}</div>}
                    </td>
                    <td>
                      <span className={`pill ${st}`}>{st === "pending" ? "waiting" : st === "expired" ? "hold ended" : st}</span>
                      <div className="tiny">
                        {b.payment_method}, {dateTime(b.created_at)}
                      </div>
                      {st === "pending" && <div className="tiny">held until {dateTime(b.hold_until)}</div>}
                    </td>
                    <td>
                      <div className="actions" style={{ justifyContent: "end" }}>
                        {st === "paid" && <>
                          <a className="b sm" href={`/booking/${b.ref}`} target="_blank" rel="noopener">View QR pass</a>
                          {b.email && <a className="b light sm" href={`mailto:${encodeURIComponent(b.email)}?subject=Your%20FREKVNCY%20pass&body=${encodeURIComponent("Your payment is confirmed. Show this QR pass at entry. " + ticketOrigin + "/booking/" + b.ref)}`}>Email pass</a>}
                        </>}
                        {st === "pending" && (
                          <form action={bookingAction}>
                            <input type="hidden" name="id" value={b.id} />
                            <input type="hidden" name="op" value="paid" />
                            <input type="hidden" name="back" value={backTo} />
                            <button className="b sm" type="submit">
                              Confirm payment & issue QR
                            </button>
                          </form>
                        )}
                        {(st === "pending" || st === "expired") && (
                          <form action={bookingAction}>
                            <input type="hidden" name="id" value={b.id} />
                            <input type="hidden" name="op" value="extend" />
                            <input type="hidden" name="back" value={backTo} />
                            <button className="b light sm" type="submit">
                              Hold 24h more
                            </button>
                          </form>
                        )}
                        {st !== "cancelled" && (
                          <form action={bookingAction}>
                            <input type="hidden" name="id" value={b.id} />
                            <input type="hidden" name="op" value="cancel" />
                            <input type="hidden" name="back" value={backTo} />
                            <button className="b danger sm" type="submit">
                              Cancel
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="muted">No bookings match. Clear the filters to see everything.</p>
        )}
      </div>

      <details className="card add">
        <summary className="b light">Add an offline booking</summary>
        <p className="tiny" style={{ marginBottom: 14 }}>
          For passes sold in person or by bank transfer. It&apos;s saved as paid and counts against the pass stock.
        </p>
        <form action={addOfflineBooking} className="grid">
          <div className="grid g4">
            <label className="f">
              Pass
              <select name="tier_id" required>
                {tiers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.event_title}: {t.name} ({inr(Number(t.price))})
                  </option>
                ))}
              </select>
            </label>
            <label className="f">
              Passes
              <input name="qty" type="number" min={1} defaultValue={1} />
            </label>
            <label className="f">
              Amount received (₹) <small>blank = full price</small>
              <input name="total" type="number" min={0} />
            </label>
            <label className="f">
              Code to credit <small>optional</small>
              <input name="code" style={{ textTransform: "uppercase" }} />
            </label>
          </div>
          <div className="grid g4">
            <label className="f">
              Name
              <input name="name" required />
            </label>
            <label className="f">
              Email
              <input name="email" type="email" />
            </label>
            <label className="f">
              Phone
              <input name="phone" />
            </label>
            <label className="f">
              Note
              <input name="notes" />
            </label>
          </div>
          <div>
            <button className="b" type="submit">
              Add booking
            </button>
          </div>
        </form>
      </details>
    </>
  );
}
