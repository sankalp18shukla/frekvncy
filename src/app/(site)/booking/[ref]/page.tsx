import QRCode from "qrcode";
import { ticketOrigin } from "@/lib/ticket";
import RefreshHold from "./RefreshHold";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Roll from "@/components/Roll";
import { getBookingByRef } from "@/lib/bookings";
import { dateRange, dateTime, inr, site } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your booking", robots: { index: false }, referrer: "no-referrer" };

export default async function BookingPage({ params }: { params: Promise<{ ref: string }> }) {
  const b = await getBookingByRef((await params).ref.toUpperCase());
  if (!b) notFound();
  const expired = b.status === "pending" && b.hold_until !== null && b.hold_until < new Date().toISOString();
  const status = expired ? "expired" : b.status;
  const reference = b.ref.slice(0, 12);
  const qr = status === "paid" ? await QRCode.toDataURL(`${ticketOrigin}/pass/${b.id}`, { width: 480, margin: 4 }) : null;
  const upi = process.env.UPI_ID;
  const upiLink = upi
    ? `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(process.env.UPI_NAME || "FREKVNCY")}&am=${b.total}&cu=INR&tn=${encodeURIComponent(reference)}`
    : null;

  const heading =
    status === "paid" ? "You're on the list" : status === "pending" ? "Your pass is held" : status === "expired" ? "This hold has ended" : "This booking was cancelled";

  return (
    <section className="sec" style={{ paddingTop: 130 }}>
      <div className="wrap">
        <article className="ticket">
          <div className="ticket-top">
            <span className="pill">
              {status === "paid" ? "Confirmed" : status === "pending" ? "Waiting for payment" : status === "expired" ? "Expired" : "Cancelled"}
            </span>
            <h1>{heading}</h1>
            <p>
              {b.event_title}, {dateRange(b.starts_on, b.ends_on)}
            </p>
          </div>
          <div className="ticket-perf" aria-hidden="true" />
          <div className="ticket-body">
            {qr && <a className="qr-pass" href={qr} download={reference + ".png"}>
              <img src={qr} alt="Your confirmed QR pass" width="240" height="240" />
              Download QR pass
            </a>}
            <div>
              <div style={{ fontSize: "0.8rem", letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.7 }}>Booking reference</div>
              <div className="ref">{reference}</div>
            </div>
            <dl>
              <div>
                <dt>Name</dt>
                <dd>{b.name}</dd>
              </div>
              <div>
                <dt>Pass</dt>
                <dd>
                  {b.tier_name} × {b.qty}
                </dd>
              </div>
              <div>
                <dt>Amount</dt>
                <dd>
                  {inr(b.total)}
                  {b.discount > 0 && <span style={{ fontWeight: 500, opacity: 0.75 }}> (saved {inr(b.discount)} with {b.coupon_code})</span>}
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd style={{ wordBreak: "break-all" }}>{b.email}</dd>
              </div>
            </dl>

            {status === "pending" && b.payment_method === "manual" && (
              <div className="pay-box">
                <b>Pay {inr(b.total)} to confirm</b>
                <p>Save this private link. Your QR pass will appear here once the team verifies payment.</p>
                <RefreshHold />
                <ol>
                  {upi ? (
                    <li>
                      Pay to <code>{upi}</code>
                      {upiLink && (
                        <>
                          {" "}
                          or{" "}
                          <a href={upiLink} style={{ fontWeight: 650 }}>
                            open your UPI app
                          </a>
                        </>
                      )}
                      .
                    </li>
                  ) : (
                    <li>The team will message you with payment details shortly.</li>
                  )}
                  <li>
                    Write <code>{reference}</code> in the payment note.
                  </li>
                  <li>
                    Send the payment screenshot to <a href={`mailto:${site.email}?subject=${encodeURIComponent("Payment for " + reference)}`}>{site.email}</a>
                    {site.whatsapp ? ` or WhatsApp ${site.whatsapp}` : ""}.
                  </li>
                </ol>
                <p style={{ fontSize: "0.9rem", opacity: 0.75 }}>
                  We&apos;re holding your pass until {dateTime(b.hold_until)}. After that it goes back on sale.
                </p>
              </div>
            )}
            {status === "pending" && b.payment_method === "razorpay" && (
              <div className="pay-box">
                <b>We haven&apos;t received your payment yet.</b>
                <p>If you paid, refresh this page in a minute. If the payment window closed, book again from the event page; this hold ends at {dateTime(b.hold_until)}.</p>
              </div>
            )}
            {status === "paid" && (
              <p>
                Save this page or screenshot it. We&apos;ll send pickup details and the trip plan to {b.email} before the trip
                {b.qty > 1 ? ", and ask for your friends' names" : ""}.
              </p>
            )}
            {(status === "expired" || status === "cancelled") && <p>If you think this is a mistake, write to {site.email} with your reference.</p>}
            <Link className="btn" href={`/events/${b.event_slug}`}>
              <Roll>Back to {b.event_title}</Roll>
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
