import { draft, payerPattern, reported, dueNow } from "@/lib/upi";
import ConfirmAction from "./ConfirmAction";
import GuestContact from "./GuestContact";
import { profileLink, whatsappNumber, mealLabel } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import { ticketOrigin } from "@/lib/ticket";
import Link from "next/link";
import { bookingState, incompleteLabel, listBookings } from "@/lib/admin-data";
import { q } from "@/lib/db";
import { companions } from "@/lib/sleigh";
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
  const currentFilter = filters.status.startsWith("missing-") ? "checkout" : filters.status;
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

      <nav className="row" aria-label="Registration filters">
        {[["", "All registrations"], ["checkout", "Incomplete registrations"], ["pending", "Pending verification"], ["paid", "Confirmed"]].map(([status,label])=>
          <Link key={status} className={currentFilter===status ? "b sm" : "b light sm"}
            aria-current={currentFilter===status ? "page" : undefined}
            href={"/admin/bookings?"+new URLSearchParams({...filters,status})}>{label}</Link>)}
      </nav>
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
            <option value="review">Profile review</option>
            <option value="paid">Confirmed</option>
            <option value="pending">Pending verification</option>
            <option value="checkout">Incomplete registrations</option>
            <option value="missing-utr">Missing UTR</option>
            <option value="missing-upi">Missing UPI ID</option>
            <option value="missing-both">Missing both</option>
            <option value="expired">Hold ended</option>
            <option value="refunded">Refunded</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className="f" style={{ minWidth: 220, flex: 2 }}>
          Search
          <input name="q" defaultValue={filters.q} placeholder="Guest, phone, code, UPI ID or UTR" />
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

      <div className="guest-list">
        {rows.length === 0 && <div className="card muted">No matching bookings. Try a different filter.</div>}
        {rows.map(b => {
          const st = bookingState(b);
          const incomplete = b.notes===draft && b.status==="pending";
          const reviewing = st === "pending" && b.notes.startsWith(reported);
          const advance = b.payment_plan === "deposit" && !b.advance_verified_at;
          const balanceDue = !!b.advance_verified_at && !b.notes && st === "pending";
          const number = whatsappNumber(b.phone);
          const profile = profileLink(b.instagram);
          const message = st === "paid"
            ? `Your entry to ${b.event_title} is confirmed. Here’s your private QR pass for ${b.qty} guest(s). ${ticketOrigin}/booking/${b.ref}`
            : balanceDue ? `Your advance for ${b.event_title} is confirmed. Pay the balance of ${inr(dueNow(b))} by 27 Dec and submit the new UTR here: ${ticketOrigin}/booking/${b.ref}`
            : reviewing ? `Please share the payment receipt for ${b.ref.slice(0,12)} so we can verify your payment of ${inr(dueNow(b))}.`
            : `Please contact the team about your booking ${b.ref.slice(0,12)} for ${b.event_title}.`;
          const token = b.pass_token ?? b.id;
          const guest = b.name + " · " + b.event_title + " · " + inr(st === "pending" ? dueNow(b) : b.total);
          function action(op: string, label: string, style = "", confirmation = "") {
            return <form action={bookingAction}>
              <input type="hidden" name="id" value={b.id} />
              <input type="hidden" name="op" value={op} />
              <input type="hidden" name="lookup" value={b.ref.slice(0, 12)} />
              <input type="hidden" name="back" value={backTo} />
              <input type="hidden" name="version" value={op === "paid" || op === "advance" ? b.hold_until ?? "" : token} />
              {confirmation
                ? <ConfirmAction label={label} description={guest + ". " + confirmation} danger={style === "danger"} />
                : <button className={`b sm ${style}`} type="submit">{label}</button>}
            </form>;
          }
          return <article key={b.id} className="card guest-row">
            <div className="guest-top">
              <span className={`pill ${st}`}>{incomplete ? incompleteLabel(b) : ({review:"Profile review",pending:balanceDue ? "Balance due" : reviewing ? "Payment under review" : "Pending verification",paid:"Confirmed",refunded:"Refunded",cancelled:"Closed",expired:b.notes.startsWith(reported) ? "UTR received · hold ended" : "Expired"})[st]}</span>
              <span className="tiny">{b.ref.slice(0,12)} · {dateTime(b.created_at)}</span>
            </div>
            <div className="guest-body">
              <div><b>{b.name || "Guest details unavailable"}</b>
                <div className="tiny">{b.email}</div>
                <div className="tiny">{b.phone} {b.city && " · " + b.city}</div>
              </div>
              <div><b>{b.tier_name} · {b.qty} {b.qty === 1 ? "guest" : "guests"}</b><div className="tiny">{b.event_title}</div>
                <div className="tiny">{b.guest_age ? b.guest_gender + " · Age " + b.guest_age : mealLabel(b.meals)}</div></div>
              <div><b>{inr(b.total)}</b><div className="tiny">{b.coupon_code} {b.discount > 0 && "−" + inr(b.discount)}</div>
                {st === "pending" && <div className="tiny">Hold ends {dateTime(b.hold_until)}</div>}</div>
            </div>
            {b.secret_santa && <p><b>Secret Santa</b> · {b.secret_santa} &nbsp; <b>After dark &amp; stay</b> · {b.after_dark}</p>}
            {companions(b).map((g,i)=><section key={i} style={{borderTop:"1px solid var(--line)",paddingTop:12}}>
              <b>{i===0 ? "Plus one" : "Guest "+(i+2)} · {g.name}</b>
              <p className="tiny">{g.email} · {g.phone} · {g.gender} · Age {g.age}</p>
              <p className="tiny">Secret Santa · {g.santa} &nbsp; After dark &amp; stay · {g.stay}</p>
              <GuestContact phone={g.phone} number={whatsappNumber(g.phone)} profile={profileLink(g.profile)} />
            </section>)}
            {b.refund_upi && <p>Refund UPI ID · <b>{b.refund_upi}</b></p>}
            <GuestContact phone={b.phone} number={number} profile={profile} />
            {b.payment_plan === "deposit" && <p className="tiny">{inr(2000 * b.qty)} advance {b.advance_verified_at ? "verified" : "to check"} · {inr(b.total - 2000 * b.qty)} balance {st === "paid" ? "paid" : "due 26–27 Dec"}</p>}
            {b.advance_receipt && <p className="tiny">Advance · {b.advance_receipt}</p>}
            {incomplete && <div className="row">
              <span className="pill pending">Incomplete registration</span>
              <span>UPI ID · <b>{b.draft_upi || "Missing"}</b></span>
              <span>UTR · <b>{b.draft_utr || "Missing"}</b></span>
              {st==="expired" && <span className="tiny">Hold ended</span>}
            </div>}
            {incomplete && <p className="payment-note">{b.email
              ? "Unverified. Match the receipt to your bank records and ask the guest to finish their original form. Do not request a second payment."
              : "Guest details were cleared when this checkout expired. Match the reference, time and amount with WhatsApp receipts and bank records."}</p>}
            {incomplete && b.email && <details className="reconcile">
              <summary>Record payment details from a receipt</summary>
              <form action={bookingAction} className="grid">
                <input type="hidden" name="op" value="record-receipt" />
                <input type="hidden" name="id" value={b.id} />
                <input type="hidden" name="lookup" value={b.ref.slice(0,12)} />
                <label className="f">Payer UPI ID<input name="payerId" defaultValue={b.draft_upi ?? ""} required maxLength={100} pattern={payerPattern} /></label>
                <label className="f">12-digit UTR<input name="utr" defaultValue={b.draft_utr ?? ""} required inputMode="numeric" pattern="[0-9]{12}" maxLength={12} /></label>
                <label><input type="checkbox" name="checked" value="1" required /> I matched this receipt and amount to the bank transaction.</label>
                <button className="b light sm" type="submit">Save for review</button>
              </form>
            </details>}
            {!incomplete && b.notes && <p className="tiny">{b.notes}</p>}
            {!incomplete && st === "pending" && <p className="payment-note">{b.refund_upi ? "Check Instagram and the WhatsApp screenshot. Match the amount and UTR against your bank records before confirming." : "Review the profile and match the amount, payer UPI ID and UTR against your bank records before confirming."}</p>}
            {b.refunded_at && <p className="tiny">Full refund recorded {dateTime(b.refunded_at)} IST · Entry revoked</p>}
            {b.payment_undone_at && <p className="tiny">Last approval undone {dateTime(b.payment_undone_at)} IST</p>}
            {b.checked_in_at && <p className="tiny">Checked in {dateTime(b.checked_in_at)} IST</p>}
            {st !== "cancelled" && st !== "refunded" && (!incomplete || b.email) && <div className="actions">
              {st === "review" && action("approve", "Approve profile")}
              {st === "paid" && <a className="b sm" download href={`/api/admin/passes/${token}`}>Download QR pass ↓</a>}
              {st === "paid" && <a className="b light sm" href={`/booking/${b.ref}`} target="_blank" rel="noopener">View QR pass</a>}
              {incomplete && number && <a className="b sm" target="_blank" rel="noopener noreferrer"
                href={`https://wa.me/${number}?text=${encodeURIComponent("If you already paid for " + b.event_title + ", please don’t pay again. Your registration is incomplete (" + incompleteLabel(b) + "). Please finish the payment form here or send us your receipt. " + ticketOrigin + "/booking/" + b.ref)}`}>Follow up on WhatsApp ↗</a>}
              {!incomplete && number && (st === "pending" || st === "paid") &&
                <a className="b sm" href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
                  {st === "paid" ? "Share pass on WhatsApp ↗" : balanceDue ? "Send balance link ↗" : reviewing ? "Request receipt on WhatsApp ↗" : "Contact guest ↗"}
                </a>}
              {advance && reviewing && action("advance", "Confirm advance", "light", "Verify the profile and receipt of " + inr(dueNow(b)) + ". This reserves the seat without issuing a pass.")}
              {!incomplete && st === "pending" && !advance && !balanceDue && action("paid", "Confirm payment & issue QR", "light", b.event_id === "ev_sleigh" ? "Confirm the profile, payment screenshot and UTR against the payment received. This issues the entry pass." : "Confirm the profile and government ID are approved and the full payment has arrived for this booking. This issues the entry pass.")}
              {(st === "pending" || st === "expired") && action("extend", "Renew 24h hold", "light")}
              {st === "paid" && b.total > 0 ? <>
                {!b.checked_in_at && (b.payment_method === "manual" || b.payment_method === "offline") &&
                  action("undo", "Undo approval", "light", "This invalidates the QR and private link and starts a new 24-hour payment hold. No money is returned.")}
                {action("refund", "Record refund", "danger", "Use this only after returning the full payment to the guest. This revokes the pass and releases the seats. It does not transfer money.")}
              </> : action("cancel", st === "review" ? "Decline" : "Cancel", "danger", "This releases the seats. Check whether a refund is due and return it manually. No money is transferred here.")}
            </div>}
          </article>;
        })}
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
