import { draft } from "@/lib/upi";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bookingState, couponStats } from "@/lib/admin-data";
import { q } from "@/lib/db";
import { listEvents } from "@/lib/events";
import { dateTime, inr } from "@/lib/format";
import type { BookingRow, TierRow } from "@/lib/types";
import CouponForm from "../CouponForm";
import Flash from "../../Flash";

export default async function EditCoupon({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const id = (await params).id;
  const [c] = await couponStats("c.id = ?", [id]);
  if (!c) notFound();
  const [events, tiers, uses] = await Promise.all([
    listEvents({ includeDrafts: true }),
    q<TierRow & { event_title: string }>(`SELECT t.*, e.title AS event_title FROM tiers t JOIN events e ON e.id = t.event_id ORDER BY e.starts_on DESC, t.sort`),
    q<BookingRow & { event_title: string }>(
      `SELECT b.*, e.title AS event_title FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.coupon_id = ? AND b.notes <> ? ORDER BY b.created_at DESC`,
      [id, draft],
    ),
  ]);
  return (
    <>
      <h1>{c.code}</h1>
      <p className="sub">
        <Link href="/admin/coupons">All codes</Link>
        {c.owner_name ? `, ${c.kind === "referral" ? "referral for" : "owned by"} ${c.owner_name}` : ""}
      </p>
      <Flash sp={searchParams} />
      <div className="grid g4">
        <div className="card stat">
          <b>{c.paid_bookings}</b>
          <span>Paid bookings</span>
        </div>
        <div className="card stat">
          <b>{c.paid_passes}</b>
          <span>Passes</span>
        </div>
        <div className="card stat">
          <b>{inr(c.revenue)}</b>
          <span>Revenue</span>
        </div>
        <div className="card stat">
          <b>{inr(c.discount_given)}</b>
          <span>Discount given</span>
        </div>
      </div>
      <div className="card">
        <h2>Settings</h2>
        <CouponForm c={c} events={events} tiers={tiers} />
      </div>
      <div className="card scroll">
        <h2>People who used it</h2>
        {uses.length ? (
          <table>
            <thead>
              <tr>
                <th>Guest</th>
                <th>Event</th>
                <th className="num">Passes</th>
                <th className="num">Paid</th>
                <th>Status</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {uses.map((b) => {
                const st = bookingState(b);
                return (
                  <tr key={b.id}>
                    <td>
                      <b>{b.name}</b>
                      <div className="tiny">
                        {b.email}, {b.phone}
                      </div>
                    </td>
                    <td>{b.event_title}</td>
                    <td className="num">{b.qty}</td>
                    <td className="num">{inr(b.total)}</td>
                    <td>
                      <span className={`pill ${st}`}>{st}</span>
                    </td>
                    <td className="tiny">{dateTime(b.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="muted">Nobody has used this code yet.</p>
        )}
      </div>
    </>
  );
}
