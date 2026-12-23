import QRCode from "qrcode";
import { redirect } from "next/navigation";
import { whatsapp } from "@/lib/trip";
import { dateTime, inr } from "@/lib/format";
import { reportPayment } from "@/lib/bookings";
import { dueNow, draft, payee, payerPattern, paymentUri, upiId } from "@/lib/upi";
import type { BookingRow } from "@/lib/types";
import PaymentWindow from "./PaymentWindow";

async function submitPayment(ref: string, form: FormData) {
  "use server";
  const path = "/booking/" + encodeURIComponent(ref);
  if (form.get("paid") !== "yes") redirect(path + "?invalid=1");
  const payerId = String(form.get("payerId") || "").trim();
  const error = await reportPayment(ref, payerId, String(form.get("utr") || "").trim(), form.get("screenshot") === "sent");
  if (error) redirect(path + "?invalid=" + error);
  redirect(path);
}

export default async function Payment({ b, invalid }: { b: BookingRow & { event_title: string; event_slug: string; tier_name: string }; invalid?: string }) {
  const reference = b.ref.slice(0, 12);
  const amount = inr(dueNow(b));
  const advance = b.payment_plan === "deposit" && !b.advance_verified_at;
  const balance = !!b.advance_verified_at;
  const reviewing = b.notes !== draft && !(balance && !b.notes);
  const expired = !b.hold_until || Date.parse(b.hold_until) <= Date.now();
  const sleigh = b.event_id === "ev_sleigh";
  const canReport = sleigh && !!b.email && b.notes === draft;
  const uri = paymentUri(dueNow(b), sleigh ? "STF Party " + b.name.slice(0, 38) : reference);
  const receipt = whatsapp + "?text=" + encodeURIComponent("Here is my screenshot for Sleigh the Frequency. STF Party · " + reference);
  const qr = !expired && !reviewing ? await QRCode.toDataURL(uri, { width: 560, margin: 4 }) : null;
  const help = <p>Already paid? Don’t pay again. <a className="ul" href={whatsapp} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a> with your booking reference and receipt.</p>;
  return <section className="sec upi-page" data-sleigh={sleigh || undefined}>
    {sleigh && <a className="ul" href="/events/sleigh-the-frequency">← Sleigh the Frequency</a>}
    <article className="ticket">
      <div className="ticket-top">
        <span>{b.event_title} · {b.tier_name} · {b.qty} {b.qty === 1 ? "guest" : "guests"}</span>
        <h1>{reviewing ? "Application received" : expired ? "Hold expired" : advance ? "Pay advance" : balance ? "Pay balance" : "Pay by UPI"}</h1>
        <strong>{amount} · {reference}</strong>
        {advance && <p>{inr(b.total - dueNow(b))} balance due 26–27 Dec · {inr(b.total)} total</p>}
        {balance && <p>{inr(2000 * b.qty)} advance verified · {inr(b.total)} total</p>}
        {b.discount > 0 && <span>Includes {inr(b.discount)} off with {b.coupon_code}</span>}
      </div>
      <div className="ticket-perf" />
      <div className="ticket-body upi-body">
        {expired && !reviewing && !canReport ? <>{help}<a href={`/events/${b.event_slug}#passes`}>Return to passes</a></> :
        reviewing ? <>
          {sleigh ? <p>We’ll review your profile and check the payment against your WhatsApp screenshot. Once approved, we’ll send the venue and entry pass on WhatsApp. Please don’t pay again.</p> : <p>Our team will verify your payment and review your profile. We’ll contact you on WhatsApp to verify each guest’s government photo ID. Bring the same original ID for the in-person check before boarding. Please don’t pay again.</p>}
          {advance && <p>Save this private link. Once your advance is verified, return here to pay the balance.</p>}
          <a className="ul" href={`/booking/${b.ref}`}>Refresh status</a>
        </> : <>
          {sleigh && <p><b>After paying, return here and submit your UTR.</b> Sending the WhatsApp screenshot alone does not complete your registration.</p>}
          <PaymentWindow until={b.hold_until!} proofOnly={canReport} expired={expired}>
          <p>Pay before {dateTime(b.hold_until)} IST. Scan with a UPI app or tap below.</p>
          {sleigh && <p>Include your name and <b>STF Party</b> in the payment note.</p>}
          <img width="220" height="220" src={qr!} alt={`UPI payment of ${amount} to ${payee}`} />
          <p><b>{payee}</b><br />{upiId}</p>
          <a className="btn" href={uri}>Pay {amount} via UPI</a>
          </PaymentWindow>
          <form action={submitPayment.bind(null, b.ref)}>
            {sleigh && <>
              <a className="ul" href={receipt} target="_blank" rel="noopener noreferrer">Send screenshot on WhatsApp ↗</a>
              <small>Attach the payment screenshot in WhatsApp, then return here to finish.</small>
              <label className="upi-confirm"><input type="checkbox" name="screenshot" value="sent" required /> I’ve sent the payment screenshot</label>
            </>}
            <label htmlFor="payerId">{sleigh ? "Your UPI ID for refunds" : "Your UPI ID"}</label>
            <input id="payerId" name="payerId" type="text" placeholder="name@bank" autoCapitalize="none"
              autoComplete="off" spellCheck={false} required pattern={payerPattern} maxLength={100}
              title="Enter your UPI ID, such as name@bank" aria-describedby="payer-hint" />
            <small id="payer-hint">{sleigh ? "Use your own UPI ID for any refund." : "Use the ID you paid from."} Never enter your UPI PIN.</small>
            <label htmlFor="utr">12-digit UPI transaction reference (UTR)</label>
            <input id="utr" name="utr" type="text" inputMode="numeric" placeholder="12-digit UTR" autoComplete="off" required pattern="[0-9]{12}" maxLength={12} />
            <label className="upi-confirm"><input type="checkbox" name="paid" value="yes" required /> I’ve paid {amount} to {payee}</label>
            {invalid && <p role="alert">{invalid === "expired" ? "We couldn’t save this payment. Don’t pay again. Contact us with your receipt." : invalid === "screenshot" ? "Confirm that you sent the screenshot." : invalid === "payer" ? (sleigh ? "Enter your own refund UPI ID." : "Enter the sender’s UPI ID from your payment receipt.") : invalid === "duplicate" ? "That reference was already submitted. Contact us if you need help." : "Check your 12-digit UTR and confirm you’ve paid."}</p>}
            <button className="btn" type="submit">Submit for verification</button>
          </form>
          <p>Your entry pass is issued only after full payment and profile verification. Keep this page open or save the link to check your status.</p>
          {help}
        </>}
      </div>
    </article>
  </section>;
}
