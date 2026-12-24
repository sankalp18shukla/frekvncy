import { draft } from "./upi";
import { q } from "./db";
import type { BookingRow, CouponRow } from "./types";

export interface CouponStat extends CouponRow {
  paid_bookings: number;
  paid_passes: number;
  pending_bookings: number;
  revenue: number;
  discount_given: number;
  event_title: string | null;
  tier_name: string | null;
}

export async function couponStats(where = "1=1", args: (string | number)[] = []): Promise<CouponStat[]> {
  const now = new Date().toISOString();
  // PostgreSQL SUM(integer) returns bigint, which the driver sends as text.
  type Aggregate = "paid_bookings" | "paid_passes" | "pending_bookings" | "revenue" | "discount_given";
  const rows = await q<Omit<CouponStat, Aggregate> & Record<Aggregate, number | string>>(
    `SELECT c.*, e.title AS event_title, t.name AS tier_name,
        COALESCE(SUM(CASE WHEN b.status = 'paid' THEN 1 ELSE 0 END), 0) AS paid_bookings,
        COALESCE(SUM(CASE WHEN b.status = 'paid' THEN b.qty ELSE 0 END), 0) AS paid_passes,
        COALESCE(SUM(CASE WHEN b.status = 'pending' AND b.hold_until > ? THEN 1 ELSE 0 END), 0) AS pending_bookings,
        COALESCE(SUM(CASE WHEN b.status = 'paid' THEN b.total ELSE 0 END), 0) AS revenue,
        COALESCE(SUM(CASE WHEN b.status = 'paid' THEN b.discount ELSE 0 END), 0) AS discount_given
       FROM coupons c
       LEFT JOIN bookings b ON b.coupon_id = c.id AND b.notes <> ?
       LEFT JOIN events e ON e.id = c.event_id
       LEFT JOIN tiers t ON t.id = c.tier_id
      WHERE ${where}
      GROUP BY c.id, e.title, t.name
      ORDER BY c.active DESC, paid_bookings DESC, c.created_at DESC`,
    [now, draft, ...args],
  );
  return rows.map(row => ({
    ...row,
    paid_bookings: Number(row.paid_bookings),
    paid_passes: Number(row.paid_passes),
    pending_bookings: Number(row.pending_bookings),
    revenue: Number(row.revenue),
    discount_given: Number(row.discount_given),
  }));
}

export type BookingListRow = BookingRow & { event_title: string; tier_name: string };

export async function listBookings(f: { event?: string; status?: string; q?: string; limit?: number }): Promise<BookingListRow[]> {
  const where: string[] = [];
  const args: (string | number)[] = [];
  const now = new Date().toISOString();
  if (f.event) {
    where.push("b.event_id = ?");
    args.push(f.event);
  }
  if (["checkout","missing-utr","missing-upi","missing-both"].includes(f.status ?? "")) {
    where.push("b.notes = ? AND b.status = 'pending'");
    args.push(draft);
    if (f.status === "missing-utr" || f.status === "missing-both") where.push("b.draft_utr IS NULL");
    if (f.status === "missing-upi" || f.status === "missing-both") where.push("b.draft_upi IS NULL");
  } else if (f.status === "refunded" || f.status === "review" || f.status === "paid" || f.status === "cancelled") {
    where.push("b.status = ?");
    args.push(f.status);
  } else if (f.status === "pending") {
    where.push("b.status = 'pending' AND b.hold_until > ? AND b.notes <> ?");
    args.push(now, draft);
  } else if (f.status === "expired") {
    where.push("b.status = 'pending' AND (b.hold_until IS NULL OR b.hold_until <= ?)");
    args.push(now);
  }
  if (f.q) {
    where.push("(b.name LIKE ? OR b.email LIKE ? OR b.phone LIKE ? OR b.ref LIKE ? OR b.coupon_code LIKE ? OR b.instagram LIKE ? OR b.notes LIKE ? OR b.advance_receipt LIKE ? OR b.additional_guests LIKE ? OR b.refund_upi LIKE ? OR b.draft_upi LIKE ? OR b.draft_utr LIKE ?)");
    const like = `%${f.q}%`;
    args.push(like, like, like, like, like, like, like, like, like, like, like, like);
  }
  return q<BookingListRow>(
    `SELECT b.*, e.title AS event_title, t.name AS tier_name
       FROM bookings b JOIN events e ON e.id = b.event_id JOIN tiers t ON t.id = b.tier_id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY b.created_at DESC
      LIMIT ${Math.min(2000, f.limit ?? 500)}`,
    args,
  );
}

export function incompleteLabel(b: BookingRow) {
  if (b.status !== "pending" || b.notes !== draft) return "";
  if (!b.draft_upi && !b.draft_utr) return "Missing UPI ID and UTR";
  if (!b.draft_upi) return "Missing UPI ID";
  if (!b.draft_utr) return "Missing UTR";
  return "Details saved · not submitted";
}

export function bookingState(b: Pick<BookingRow, "status" | "hold_until">): "review" | "paid" | "pending" | "expired" | "refunded" | "cancelled" {
  if (b.status === "pending" && (!b.hold_until || b.hold_until <= new Date().toISOString())) return "expired";
  return b.status;
}

/** ISO → value for <input type="datetime-local"> in India time */
export function isoToIstInput(iso: string | null): string {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 16);
}
