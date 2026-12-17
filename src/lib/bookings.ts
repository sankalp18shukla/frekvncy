import { randomBytes } from "node:crypto";
import { db, q1, run } from "./db";
import { getEventBySlug } from "./events";
import { normCode, normEmail, quote } from "./pricing";
import { createOrder, razorpayEnabled } from "./razorpay";
import type { BookingRow } from "./types";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function makeRef(): string {
  const b = randomBytes(26);
  return "FRK-" + Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join("");
}

export interface BookingInput {
  eventSlug: string;
  tierId: string;
  qty: number;
  name: string;
  email: string;
  phone: string;
  city?: string;
  instagram?: string;
  notes?: string;
  code?: string;
}

export type CreateResult =
  | { ok: true; ref: string; total: number; status: "paid" | "pending"; razorpay?: { orderId: string; keyId: string; amount: number } }
  | { ok: false; error: string; field?: string };

const RAZORPAY_HOLD_MIN = 20;

export async function createBooking(input: BookingInput): Promise<CreateResult> {
  if (!Number.isSafeInteger(input.qty) || input.qty < 1) return { ok: false, error: "Choose a whole number of passes." };
  const name = (input.name || "").trim();
  const email = normEmail(input.email);
  const phone = (input.phone || "").trim();
  if (name.length < 2) return { ok: false, error: "Add your full name.", field: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Add an email address we can send your pass to.", field: "email" };
  if (phone.replace(/\D/g, "").length < 10) return { ok: false, error: "Add a 10-digit phone number.", field: "phone" };

  const event = await getEventBySlug(input.eventSlug);
  if (!event || !event.ticketing) return { ok: false, error: "Passes for this event aren't on sale." };

  const online = razorpayEnabled();
  const client = await db();
  const tx = await client.transaction("write");
  let ref = "";
  let total = 0;
  let status: "paid" | "pending" = "pending";
  let id = "";
  try {
    const qt = await quote(
      { eventId: event.id, tierId: input.tierId, qty: input.qty, code: input.code, email, phone },
      tx,
    );
    if (!qt.ok) {
      await tx.rollback();
      return { ok: false, error: qt.error || "Something about this booking isn't right." };
    }
    if (normCode(input.code) && qt.couponError) {
      await tx.rollback();
      return { ok: false, error: qt.couponError, field: "code" };
    }
    total = qt.total;
    status = total === 0 ? "paid" : "pending";
    const holdMs = online ? RAZORPAY_HOLD_MIN * 60_000 : Number(process.env.MANUAL_HOLD_HOURS || 24) * 3600_000;
    const now = new Date();
    id = "bk_" + randomBytes(16).toString("hex");
    ref = makeRef();
    await tx.execute({
      sql: `INSERT INTO bookings (id, ref, event_id, tier_id, qty, name, email, phone, city, instagram, notes,
              unit_price, subtotal, discount, total, coupon_id, coupon_code, status, payment_method, hold_until, paid_at, created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [
        id, ref, event.id, input.tierId, Math.floor(input.qty), name, email, phone,
        (input.city || "").trim(), (input.instagram || "").trim().replace(/^@/, ""), (input.notes || "").trim().slice(0, 600),
        qt.unit, qt.subtotal, qt.discount, qt.total, qt.coupon?.id ?? null, qt.coupon?.code ?? null,
        status, total === 0 ? "free" : online ? "razorpay" : "manual",
        status === "paid" ? null : new Date(now.getTime() + holdMs).toISOString(),
        status === "paid" ? now.toISOString() : null, now.toISOString(),
      ],
    });
    await tx.commit();
  } catch (err) {
    await tx.rollback();
    console.error(err);
    return { ok: false, error: "We couldn't save your booking. Try again in a moment." };
  }

  if (status === "pending" && online) {
    try {
      const order = await createOrder(total, ref, { booking: ref, event: event.slug });
      await run(`UPDATE bookings SET razorpay_order_id = ? WHERE id = ?`, [order.id, id]);
      return { ok: true, ref, total, status, razorpay: { orderId: order.id, keyId: process.env.RAZORPAY_KEY_ID!, amount: order.amount } };
    } catch (err) {
      console.error(err);
      await run(`UPDATE bookings SET status = 'cancelled' WHERE id = ?`, [id]);
      return { ok: false, error: "Online payment isn't available right now. Try again shortly." };
    }
  }
  return { ok: true, ref, total, status };
}

export async function getBookingByRef(ref: string) {
  return q1<BookingRow & { event_title: string; event_slug: string; tier_name: string; starts_on: string; ends_on: string | null }>(
    `SELECT b.*, e.title AS event_title, e.slug AS event_slug, e.starts_on, e.ends_on, t.name AS tier_name
       FROM bookings b JOIN events e ON e.id = b.event_id JOIN tiers t ON t.id = b.tier_id
      WHERE b.ref = ?`,
    [ref],
  );
}

export async function markPaid(where: { id?: string; orderId?: string }, paymentId?: string) {
  const now = new Date().toISOString();
  if (where.orderId) {
    return run(
      `UPDATE bookings SET status = 'paid', paid_at = ?, razorpay_payment_id = COALESCE(?, razorpay_payment_id), hold_until = NULL
        WHERE razorpay_order_id = ? AND status <> 'paid'`,
      [now, paymentId ?? null, where.orderId],
    );
  }
  return q1<{ id: string }>(
    `UPDATE bookings SET status = 'paid', paid_at = ?, hold_until = NULL
     WHERE id = ? AND status = 'pending' AND hold_until > ? RETURNING id`,
    [now, where.id!, now],
  );
}
