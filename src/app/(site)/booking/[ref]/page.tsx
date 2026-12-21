import Payment from "./Payment";
import QRCode from "qrcode";
import { ticketOrigin } from "@/lib/ticket";
import { mealLabel } from "@/lib/application";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Roll from "@/components/Roll";
import { getBookingByRef } from "@/lib/bookings";
import { dateRange, inr } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your booking", robots: { index: false }, referrer: "no-referrer" };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ invalid?: string }> }) {
  const b = await getBookingByRef((await params).ref.toUpperCase());
  if (b?.status === "pending" && b.payment_method === "manual" && b.total > 0) {
    return <Payment b={b} invalid={(await searchParams).invalid} />;
  }
  if (!b || b.status !== "paid") notFound();
  const reference = b.ref.slice(0, 12);
  const qr = await QRCode.toDataURL(`${ticketOrigin}/pass/${b.pass_token ?? b.id}`, { width: 480, margin: 4 });

  return (
    <section className="sec" style={{ paddingTop: 130 }}>
      <div className="wrap">
        <article className="ticket">
          <div className="ticket-top">
            <span className="pill">Confirmed</span>
            <h1>You’re on the list</h1>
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
                  {b.tier_name} · {b.qty} {b.qty === 1 ? "guest" : "guests"}
                </dd>
              </div>
              <div>
                <dt>Amount</dt>
                <dd>
                  {inr(b.total)}
                  {b.discount > 0 && <span style={{ fontWeight: 500, opacity: 0.75 }}> (saved {inr(b.discount)} with {b.coupon_code})</span>}
                </dd>
              </div>
              {b.meals && <div><dt>Meals</dt><dd>{mealLabel(b.meals)}</dd></div>}
            </dl>
            <p>Save this QR pass and show it at entry.</p>
            <Link className="btn" href={`/events/${b.event_slug}`}>
              <Roll>Back to {b.event_title}</Roll>
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
