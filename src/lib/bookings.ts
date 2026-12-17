import { randomBytes } from "node:crypto";
import { db, q1, run } from "./db";
import { getEventBySlug } from "./events";
import { normCode, normEmail, quote } from "./pricing";
import { profileLink, whatsappNumber } from "./application";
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
  instagram: string;
  meals: string[];
  notes?: string;
  code?: string;
}

export type CreateResult =
  | { ok: true; status: "review" }
  | { ok: false; error: string; field?: string };

export async function createBooking(input: BookingInput): Promise<CreateResult> {
  if (!Number.isSafeInteger(input.qty) || input.qty < 1) return { ok: false, error: "Choose a whole number of passes." };
  const name = (input.name || "").trim();
  const email = normEmail(input.email);
  const phone = (input.phone || "").trim();
  if (name.length < 2) return { ok: false, error: "Add your full name.", field: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Add an email address we can send your pass to.", field: "email" };
  if (!whatsappNumber(phone)) return { ok: false, error: "Enter a valid WhatsApp number.", field: "phone" };
  const profile = profileLink(input.instagram);
  if (!profile) return { ok: false, error: "Add your Instagram @handle or a social profile link.", field: "profile" };
  if (!Array.isArray(input.meals) || input.meals.length !== input.qty ||
      input.meals.some(m => m !== "veg" && m !== "nonveg")) {
    return { ok: false, error: "Choose veg or non-veg for each guest.", field: "meals" };
  }

  const event = await getEventBySlug(input.eventSlug);
  if (!event || !event.ticketing) return { ok: false, error: "Passes for this event aren't on sale." };

  const client = await db();
  const tx = await client.transaction("write");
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
    await tx.execute({
      sql: `INSERT INTO bookings (id, ref, event_id, tier_id, qty, name, email, phone, city, instagram, notes, meals,
              unit_price, subtotal, discount, total, coupon_id, coupon_code, status, payment_method, created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'review','manual',?)`,
      args: [
        "bk_" + randomBytes(16).toString("hex"), makeRef(), event.id, input.tierId, input.qty, name, email, phone,
        (input.city || "").trim(), profile, (input.notes || "").trim().slice(0, 600), input.meals.join(","),
        qt.unit, qt.subtotal, qt.discount, qt.total, qt.coupon?.id ?? null, qt.coupon?.code ?? null,
        new Date().toISOString(),
      ],
    });
    await tx.commit();
  } catch (err) {
    await tx.rollback();
    console.error(err);
    return { ok: false, error: "We couldn't save your booking. Try again in a moment." };
  }

  return { ok: true, status: "review" };
}

// Approval starts the hold. Recheck capacity, code limits and price under the same lock.
export async function approveProfile(id: string, renew = false) {
  const tx = await (await db()).transaction("write");
  try {
    const result = await tx.execute({ sql: "SELECT * FROM bookings WHERE id = ?", args: [id] });
    const b = result.rows[0] as unknown as BookingRow | undefined;
    if (!b || b.status !== (renew ? "pending" : "review")) {
      await tx.rollback();
      return "This application has already changed. Refresh to see its status.";
    }
    const now = new Date();
    if (!renew || !b.hold_until || b.hold_until <= now.toISOString()) {
      const qt = await quote({ eventId: b.event_id, tierId: b.tier_id, qty: b.qty,
        email: b.email, phone: b.phone, code: b.coupon_code || "" }, tx);
      if (!qt.ok || qt.couponError || qt.total !== b.total || (qt.coupon?.id ?? null) !== b.coupon_id) {
        await tx.rollback();
        return qt.error || qt.couponError || "Price or discount changed. Request a fresh application.";
      }
    }
    const free = b.total === 0;
    const until = new Date(now.getTime() + 86400000).toISOString();
    await tx.execute({ sql: "UPDATE bookings SET status=?, hold_until=?, paid_at=?, payment_method=? WHERE id=?",
      args: [free ? "paid" : "pending", free ? null : until, free ? now.toISOString() : null, free ? "free" : "manual", id] });
    await tx.commit();
    return null;
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

export async function getBookingByRef(ref: string) {
  return q1<BookingRow & { event_title: string; event_slug: string; tier_name: string; starts_on: string; ends_on: string | null }>(
    `SELECT b.*, e.title AS event_title, e.slug AS event_slug, e.starts_on, e.ends_on, t.name AS tier_name
       FROM bookings b JOIN events e ON e.id = b.event_id JOIN tiers t ON t.id = b.tier_id
      WHERE b.ref = ?`,
    [ref],
  );
}

export async function markPaid(where: { id?: string; orderId?: string; hold?: string }, paymentId?: string) {
  const now = new Date().toISOString();
  if (where.orderId) {
    return run(
      `UPDATE bookings SET status = 'paid', paid_at = ?, razorpay_payment_id = COALESCE(?, razorpay_payment_id), hold_until = NULL
        WHERE razorpay_order_id = ? AND status = 'pending' AND payment_method = 'razorpay'`,
      [now, paymentId ?? null, where.orderId],
    );
  }
  return q1<{ id: string }>(
    `UPDATE bookings SET status = 'paid', paid_at = ?, hold_until = NULL, pass_token = ?
     WHERE id = ? AND status = 'pending' AND hold_until > ? AND hold_until = ? RETURNING id`,
    [now, "qr_" + randomBytes(20).toString("hex"), where.id!, now, where.hold ?? ""],
  );
}

// Rotate the private guest URL as well as the QR, keeping the visible reference stable.
export async function reversePayment(id: string, token: string, operation: "undo" | "refund") {
  const now = new Date();
  const current = "WHERE id = ? AND COALESCE(pass_token,id) = ? AND status='paid' AND total>0";
  if (operation === "refund") {
    return q1(`UPDATE bookings SET status='refunded', refunded_at=? ${current} RETURNING id`,
      [now.toISOString(), id, token]);
  }
  return q1(`UPDATE bookings SET status='pending', payment_undone_at=?, paid_at=NULL, hold_until=?,
    ref=substr(ref,1,12) || ?, pass_token=NULL
    ${current} AND checked_in_at IS NULL AND payment_method IN ('manual','offline') RETURNING id`,
    [now.toISOString(), new Date(now.getTime() + 86400000).toISOString(), makeRef().slice(12), id, token]);
}
