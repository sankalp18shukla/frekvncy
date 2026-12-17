import Link from "next/link";
import { bookingState, couponStats, listBookings } from "@/lib/admin-data";
import { isUpcoming, listEvents, tierViews } from "@/lib/events";
import { dateRange, dateTime, inr } from "@/lib/format";
import { razorpayEnabled } from "@/lib/razorpay";

export default async function Overview() {
  const events = (await listEvents({ includeDrafts: true })).filter((e) => e.ticketing);
  const live = events.filter(isUpcoming).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  const focus = live[0] ?? events[0] ?? null;
  const tiers = focus ? await tierViews(focus.id) : [];
  const bookings = focus ? await listBookings({ event: focus.id }) : [];
  const paid = bookings.filter((b) => b.status === "paid");
  const pending = bookings.filter((b) => bookingState(b) === "pending");
  const revenue = paid.reduce((s, b) => s + b.total, 0);
  const passes = paid.reduce((s, b) => s + b.qty, 0);
  const capacity = tiers.reduce((s, t) => s + t.quantity, 0);
  const referrals = (await couponStats()).filter((c) => c.paid_bookings > 0 || c.pending_bookings > 0).slice(0, 8);
  const recent = (await listBookings({ limit: 8 })).slice(0, 8);

  return (
    <>
      <h1>Overview</h1>
      <p className="sub">
        {focus ? (
          <>
            {focus.title}, {dateRange(focus.starts_on, focus.ends_on)}. <Link href={`/admin/events/${focus.id}`}>Edit passes</Link>
          </>
        ) : (
          "No ticketed events yet. Create one under Events and passes."
        )}
        {!razorpayEnabled() && " Online payment is off, so guests pay by UPI and you mark bookings paid."}
      </p>

      {focus && (
        <>
          <div className="grid g4">
            <div className="card stat">
              <b>{inr(revenue)}</b>
              <span>Collected</span>
            </div>
            <div className="card stat">
              <b>
                {passes}
                <span style={{ fontSize: "1rem", color: "var(--soft)" }}> / {capacity}</span>
              </b>
              <span>Passes confirmed</span>
            </div>
            <div className="card stat">
              <b>{pending.reduce((s, b) => s + b.qty, 0)}</b>
              <span>
                Passes held, waiting for payment{" "}
                {pending.length > 0 && <Link href={`/admin/bookings?event=${focus.id}&status=pending`}>Review</Link>}
              </span>
            </div>
            <div className="card stat">
              <b>{inr(pending.reduce((s, b) => s + b.total, 0))}</b>
              <span>Due on held bookings</span>
            </div>
          </div>

          <div className="card">
            <h2>Passes left</h2>
            <div className="grid" style={{ gap: 20 }}>
              {tiers.map((t) => (
                <div key={t.id}>
                  <div className="head" style={{ marginBottom: 6 }}>
                    <b>
                      {t.name} <span className="muted">{inr(t.price)}</span>
                    </b>
                    <span className="tiny">
                      <span className={`pill ${t.state === "on_sale" ? "on" : t.state === "sold_out" ? "off" : ""}`}>{t.state.replace("_", " ")}</span>{" "}
                      {t.remaining} of {t.quantity} left
                    </span>
                  </div>
                  <div className="bar" aria-hidden="true">
                    <i className="s" style={{ width: `${(t.sold / Math.max(1, t.quantity)) * 100}%` }} />
                    <i className="h" style={{ width: `${(t.held / Math.max(1, t.quantity)) * 100}%` }} />
                  </div>
                  <div className="legend">
                    <span>
                      <i style={{ background: "var(--accent)" }} />
                      {t.sold} paid
                    </span>
                    <span>
                      <i style={{ background: "#e8a87c" }} />
                      {t.held} held
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="grid g2">
        <div className="card">
          <div className="head">
            <h2>Codes bringing people in</h2>
            <Link className="b light sm" href="/admin/coupons">
              All codes
            </Link>
          </div>
          {referrals.length ? (
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Owner</th>
                  <th className="num">Paid</th>
                  <th className="num">Passes</th>
                  <th className="num">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {referrals.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/coupons/${c.id}`}>
                        <b>{c.code}</b>
                      </Link>
                    </td>
                    <td>{c.owner_name || <span className="muted">—</span>}</td>
                    <td className="num">{c.paid_bookings}</td>
                    <td className="num">{c.paid_passes}</td>
                    <td className="num">{inr(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted">No code has been used yet. Create referral codes for your crew under Codes and referrals.</p>
          )}
        </div>
        <div className="card">
          <div className="head">
            <h2>Latest bookings</h2>
            <Link className="b light sm" href="/admin/bookings">
              All bookings
            </Link>
          </div>
          {recent.length ? (
            <table>
              <tbody>
                {recent.map((b) => {
                  const st = bookingState(b);
                  return (
                    <tr key={b.id}>
                      <td>
                        <b>{b.name}</b>
                        <div className="tiny">
                          {b.tier_name} × {b.qty}, {dateTime(b.created_at)}
                        </div>
                      </td>
                      <td className="num">{inr(b.total)}</td>
                      <td>
                        <span className={`pill ${st}`}>{st}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="muted">No bookings yet. They appear here as soon as someone reserves a pass.</p>
          )}
        </div>
      </div>
    </>
  );
}
