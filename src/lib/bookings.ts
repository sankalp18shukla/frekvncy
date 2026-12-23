import { balanceDeadline, policyVersion, draft, payerPattern, reported, upiId } from "./upi";
import { partyGuest, type PartyGuest } from "./sleigh";
import { sleighSlug } from "./launch";
import { randomBytes } from "node:crypto";
import { db, q1, run } from "./db";
import { getEventBySlug } from "./events";
import { normCode, normEmail, quote } from "./pricing";
import { socialLink, whatsappNumber } from "./application";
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
  platform?: string;
  meals: string[];
  companions?: unknown;
  age?: string;
  gender?: string;
  santa?: string;
  stay?: string;
  expectedTotal: number;
  plan: "deposit" | "full";
  expectedDue: number;
  policy: string;
  code?: string;
}

export type CreateResult =
  | { ok: true; status: "review" | "pending"; ref: string }
  | { ok: false; error: string; field?: string };

export async function createBooking(input: BookingInput): Promise<CreateResult> {
  if (!Number.isSafeInteger(input.qty) || input.qty < 1) return { ok: false, error: "Choose a whole number of passes." };
  const name = (input.name || "").trim();
  const email = normEmail(input.email);
  const phone = (input.phone || "").trim();
  if (name.length < 2) return { ok: false, error: "Add your full name.", field: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Add an email address we can send your pass to.", field: "email" };
  if (!whatsappNumber(phone)) return { ok: false, error: "Enter a valid WhatsApp number.", field: "phone" };
  const profile = socialLink(input.instagram, input.platform);
  if (!profile) return { ok: false, error: "Enter your social username without a profile URL.", field: "profile" };
  const sleigh = input.eventSlug === sleighSlug;
  const guests: PartyGuest[] = [];
  if (sleigh) {
    const extra = input.companions ?? [];
    if (!Array.isArray(extra) || extra.length !== input.qty - 1 || input.platform !== "Instagram" ||
        !partyGuest({ ...input, profile: input.instagram })) {
      return { ok:false, error:"Check the guest count and complete all guest details." };
    }
    for (const raw of extra) {
      const guest = partyGuest(raw);
      if (!guest) return {ok:false,error:"Complete all details for guest " + (guests.length + 2) + "."};
      guests.push(guest);
    }
    input.meals = [];
    input.city = "";
  } else if (!Array.isArray(input.meals) || input.meals.length !== input.qty ||
      input.meals.some(m => m !== "veg" && m !== "nonveg")) {
    return { ok: false, error: "Choose veg or non-veg for each guest.", field: "meals" };
  }

  const event = await getEventBySlug(input.eventSlug);
  if (!event || !event.ticketing) return { ok: false, error: "Passes for this event aren't on sale." };

  if ((event.id === "ev_sleigh") !== sleigh) return {ok:false,error:"Event unavailable."};
  if (input.policy !== policyVersion) return { ok: false, error: "Please refresh the page and accept the updated Privacy & Refund Policy." };
  if (input.plan !== "full") {
    return { ok: false, error: "Full payment is required. Refresh the page to continue." };
  }
  const client = await db();
  const tx = await client.transaction("write");
  try {
    // A checkout holds capacity but is not a submitted registration.
    await tx.execute({ sql: `UPDATE bookings SET name='', email='', phone='', instagram='', city='', meals='', additional_guests=NULL, guest_age=NULL, guest_gender=NULL, secret_santa=NULL, after_dark=NULL, coupon_id=NULL, coupon_code=NULL
      WHERE notes = ? AND status = 'pending' AND hold_until <= ? AND email <> ''
        AND (event_id <> 'ev_sleigh' OR hold_until <= ?)`,
      // Keep Christmas contact details for seven days to reconcile manual transfers.
      args: [draft, new Date().toISOString(), new Date(Date.now()-7*86400000).toISOString()] });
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
    if (input.expectedTotal !== qt.total || input.expectedDue !== qt.total) {
      await tx.rollback();
      return { ok: false, error: "The price changed. Check the new total and continue again." };
    }
    const ref = makeRef();
    const status = qt.total ? "pending" : "review";
    const hold = qt.total ? new Date(Date.now() + 15 * 60000).toISOString() : null;
    await tx.execute({
      sql: `INSERT INTO bookings (id, ref, event_id, tier_id, qty, name, email, phone, city, instagram, notes, meals,
              unit_price, subtotal, discount, total, coupon_id, coupon_code, status, payment_method, hold_until, created_at, payment_plan, policy_version, policy_accepted_at, guest_age, guest_gender, secret_santa, after_dark, additional_guests)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'manual',?,?,?,?,?,?,?,?,?,?)`,
      args: [
        "bk_" + randomBytes(16).toString("hex"), ref, event.id, input.tierId, input.qty, name, email, phone,
        (input.city || "").trim(), profile, qt.total ? draft : "", input.meals.join(","),
        qt.unit, qt.subtotal, qt.discount, qt.total, qt.coupon?.id ?? null, qt.coupon?.code ?? null,
        status, hold, new Date().toISOString(), input.plan, sleigh ? "sleigh-2026-12-21" : policyVersion, new Date().toISOString(),
        sleigh ? input.age! : null, sleigh ? input.gender! : null,
        sleigh ? input.santa! : null, sleigh ? input.stay! : null, guests.length ? JSON.stringify(guests) : null,
      ],
    });
    await tx.commit();
    return { ok: true, status, ref };
  } catch (err) {
    await tx.rollback();
    console.error(err);
    return { ok: false, error: "We couldn't save your booking. Try again in a moment." };
  }
}

// Approval starts the hold. Recheck capacity, code limits and price under the same lock.
export async function approveProfile(id: string, renew = false) {
  const tx = await (await db()).transaction("write");
  try {
    const result = await tx.execute({ sql: "SELECT * FROM bookings WHERE id = ?", args: [id] });
    const b = result.rows[0] as unknown as BookingRow | undefined;
    if (!b || (b.notes === draft && !b.email) || b.status !== (renew ? "pending" : "review")) {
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
     WHERE id = ? AND status = 'pending' AND hold_until > ? AND hold_until = ? AND notes <> ?
       AND (COALESCE(payment_plan,'full') <> 'deposit' OR (advance_verified_at IS NOT NULL AND notes LIKE 'UPI reference%')) RETURNING id`,
    [now, "qr_" + randomBytes(20).toString("hex"), where.id!, now, where.hold ?? "", draft],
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

// A UTR is a guest claim. Only admin confirmation issues the entry pass.
export async function reportPayment(ref: string, payerId: string, utr: string, screenshotSent = false) {
  if (payerId.length > 100 || !new RegExp(`^${payerPattern}$`).test(payerId) || payerId.toLowerCase() === upiId) {
    return "payer";
  }
  if (!/^[0-9]{12}$/.test(utr) || /^(.)\1+$/.test(utr)) return "invalid";
  const tx = await (await db()).transaction("write");
  try {
    // Older receipts stored just the reference. Match both formats regardless of payer.
    const key = reported + utr;
    const record = (await tx.execute({sql:"SELECT * FROM bookings WHERE ref = ?",args:[ref]})).rows[0] as unknown as BookingRow | undefined;
    const sleigh = record?.event_id === "ev_sleigh";
    if (sleigh && !screenshotSent) {
      await tx.rollback();
      return "screenshot";
    }
    const note = key + (sleigh ? " · Screenshot marked sent on WhatsApp" : " · Payer UPI ID " + payerId);
    const other = await tx.execute({ sql: "SELECT 1 FROM bookings WHERE (notes = ? OR notes LIKE ? OR advance_receipt LIKE ?) LIMIT 1", args: [key, key + " · %", key + " · %"] });
    if (other.rows.length) {
      await tx.rollback();
      return "duplicate";
    }
    const now = new Date();
    const late = sleigh && record?.notes === draft && record.status === "pending" &&
      !!record.email && !!record.hold_until && record.hold_until <= now.toISOString();
    let hold = new Date(now.getTime() + 86400000).toISOString();
    if (late) {
      // Accept the evidence even when capacity or price changed, but never silently
      // reserve expired inventory. The team can reconcile that receipt manually.
      const qt = await quote({eventId:record.event_id, tierId:record.tier_id, qty:record.qty,
        email:record.email, phone:record.phone, code:record.coupon_code || ""}, tx);
      if (!qt.ok || qt.couponError || qt.total !== record.total || (qt.coupon?.id ?? null) !== record.coupon_id)
        hold = record.hold_until!;
    }
    const saved = await tx.execute({
      sql: `UPDATE bookings SET notes = ?, refund_upi = ?, hold_until = ?, created_at = ?
        WHERE ref = ? AND status = 'pending' AND payment_method = 'manual'
          AND (hold_until > ? OR (event_id='ev_sleigh' AND email<>'' AND notes=?))
          AND (notes = ? OR (advance_verified_at IS NOT NULL AND notes = '')) RETURNING id`,
      args: [note, sleigh ? payerId : null, hold, now.toISOString(), ref, now.toISOString(), draft, draft],
    });
    if (!saved.rows.length) {
      await tx.rollback();
      return "expired";
    }
    await tx.commit();
    return null;
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

export async function confirmAdvance(id: string, hold: string) {
  const now = new Date().toISOString();
  if (now >= balanceDeadline) return null;
  return q1(`UPDATE bookings SET advance_verified_at = ?, advance_receipt = notes, notes = '', hold_until = ?
    WHERE id = ? AND hold_until = ? AND hold_until > ? AND payment_plan = 'deposit' AND status = 'pending'
    AND advance_verified_at IS NULL AND notes LIKE ? RETURNING id`,
    [now, balanceDeadline, id, hold, now, reported + "%"]);
}
