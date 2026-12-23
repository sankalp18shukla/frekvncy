import { companions } from "@/lib/sleigh";
import { draft, advancePerGuest, dueNow } from "@/lib/upi";
import Link from "next/link";
import { bookingState, incompleteLabel, couponStats, listBookings } from "@/lib/admin-data";
import { isUpcoming, listEvents, tierViews } from "@/lib/events";
import { dateRange, dateTime, inr } from "@/lib/format";
import Icon from "./Icon";
import { requireAdmin } from "@/lib/auth";

export default async function Overview() {
  await requireAdmin();
  const events = (await listEvents({ includeDrafts: true })).filter((e) => e.ticketing);
  const live = events.filter(isUpcoming).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  const focus = live[0] ?? events[0] ?? null;
  const tiers = focus ? await tierViews(focus.id) : [];
  const bookings = focus ? await listBookings({ event: focus.id, limit: 2000 }) : [];
  const paid = bookings.filter((b) => b.status === "paid");
  const pending = bookings.filter((b) => bookingState(b) === "pending" && b.notes !== draft);
  const revenue = paid.reduce((s, b) => s + b.total, 0);
  const advances = pending.reduce((s, b) => s + (b.advance_verified_at ? advancePerGuest * b.qty : 0), 0);
  const passes = paid.reduce((s, b) => s + b.qty, 0);
  const capacity = tiers.reduce((s, t) => s + t.quantity * (focus?.id === "ev_sleigh" ? t.max_per_booking : 1), 0);
  const choices = paid.flatMap(b=>[{santa:b.secret_santa,stay:b.after_dark}, ...companions(b)]);
  const referrals = (await couponStats()).filter((c) => c.paid_bookings > 0 || c.pending_bookings > 0).slice(0, 8);
  const recent = (await listBookings({ limit: 8 })).slice(0, 8);

  const review = bookings.filter(b => b.status === "review");
  const meals = paid.flatMap(b => b.meals?.split(",") ?? []);
  const veg = meals.filter(m => m === "veg").length;
  const due = pending.reduce((s, b) => s + dueNow(b), 0);
  const metrics = [
    ["guests", "To review", review.length, "review"],
    ["clock", "Pending verification", pending.length, "pending"],
    ["ticket", "Confirmed passes", capacity >= 2147483647 ? passes : passes + " / " + capacity, "paid"],
    ["cash", "Fully paid", inr(revenue), "paid"],
  ] as const;

  return (
    <>
      <div className="head page-title">
        <h1>Overview</h1>
        <Link className="b" href="/admin/bookings?status=pending">Review applications <Icon name="arrow" /></Link>
      </div>
      <nav className="row" aria-label="Incomplete registrations">
        <Link className="b light" href="/admin/bookings?status=checkout">Incomplete registrations ↗</Link>
        {live.map(e=><Link key={e.id} className="b light" href={`/admin/bookings?status=checkout&event=${e.id}`}>{e.title} ↗</Link>)}
      </nav>
      {focus ? <>
        <section className="adm-hero">
          <img src={focus.cover_image || "/media/bus-road.webp"} alt="" />
          <div><span className="rail-label">{focus.published ? isUpcoming(focus) ? "Upcoming event" : "Past event" : "Draft"}</span>
            <h2>{focus.title}</h2>
            <div className="event-meta"><Icon name="date" /> {dateRange(focus.starts_on,focus.ends_on)} <span>{focus.city}</span></div>
          </div>
          <Link className="b" href={`/admin/events/${focus.id}`}>Edit event ↗</Link>
        </section>
        <div className="metrics">
          {metrics.map(([icon,label,value,state])=>
            <Link key={icon} className="card metric" href={`/admin/bookings?event=${focus.id}&status=${state}`}>
              <span><i><Icon name={icon} /></i>{label}</span>
              <b>{value}</b>
            </Link>)}
        </div>
        <div className="overview-row">
          <section className="card">
            <div className="head"><h2>Pass availability</h2><Link className="tiny" href={`/admin/events/${focus.id}`}>Manage passes ↗</Link></div>
            {tiers.map(t => <div className="tier-line" key={t.id}>
              <div className="head"><b>{t.name} <span className="tiny">{inr(t.price)}</span></b>
                <span className="tiny">{t.quantity === 2147483647 ? "Uncapped" : t.remaining + " of " + t.quantity + " left"} · {t.state.replaceAll("_"," ")}</span>
              </div>
              <div className="bar"><i className="s" style={{ width: 100*t.sold/Math.max(t.quantity,1)+"%" }} />
                <i className="h" style={{ width: 100*t.held/Math.max(t.quantity,1)+"%" }} /></div>
              <div className="legend"><span><i style={{background:"var(--accent)"}} />{t.sold} paid</span><span><i style={{background:"#e8a87c"}} />{t.held} held</span></div>
            </div>)}
            {focus.id !== "ev_sleigh" && <div className="due">Verified advances on hold <b>{inr(advances)}</b></div>}
            <div className="due">Next payment due or in review <b>{inr(due)}</b></div>
          </section>
          <section className="card">
            {focus.id === "ev_sleigh" ? <>
              <h2>Christmas guest list</h2>
              <p>Confirmed guests</p>
              <div className="due">Secret Santa <b>{choices.filter(g=>g.santa==="Yes").length}</b></div>
              <div className="due">After dark &amp; stay <b>{choices.filter(g=>g.stay==="Yes").length}</b></div>
              <Link className="b" href="/admin/bookings?event=ev_sleigh">View registrations ↗</Link>
            </> : <><h2>Meal preferences</h2>
            <div className="meal-ring">
              <div style={{ background: `conic-gradient(#287766 ${100*veg/Math.max(1,passes)}%, #c2634e 0 ${100*meals.length/Math.max(1,passes)}%, #eee9e6 0)` }}>
                <b>{passes}<small>Confirmed</small></b>
              </div>
              <dl><dt>Veg</dt><dd>{veg}</dd><dt>Non-veg</dt><dd>{meals.length-veg}</dd><dt>Unspecified</dt><dd>{passes-meals.length}</dd></dl>
            </div></>}
          </section>
        </div>
      </> : <Link className="b" href="/admin/events">Create your first event</Link>}
      <div className="grid g2">
        <div className="card scroll">
          <div className="head">
            <h2>Referral performance</h2>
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
            <p className="muted">Code usage and revenue will appear here after the first redemption.</p>
          )}
        </div>
        <div className="card scroll">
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
                        <b>{b.name || b.ref.slice(0,12)}</b>
                        <div className="tiny">
                          {b.tier_name} · {b.qty} guest(s), {dateTime(b.created_at)}
                        </div>
                      </td>
                      <td className="num">{inr(b.total)}</td>
                      <td>
                        <span className={`pill ${st}`}>{incompleteLabel(b) || st}</span>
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
