import type { CouponRow, TierView } from "./types";
import { tierViews, type Exec } from "./events";
import { db, plain } from "./db";

export interface QuoteInput {
  eventId: string;
  tierId: string;
  qty: number;
  code?: string;
  email?: string;
  phone?: string;
}

export interface Quote {
  ok: boolean;
  error?: string;
  couponError?: string;
  tier?: TierView;
  unit: number;
  subtotal: number;
  discount: number;
  total: number;
  coupon?: { id: string; code: string; label: string; kind: CouponRow["kind"]; owner: string };
}

export const normCode = (c?: string) => (c || "").trim().toUpperCase().replace(/\s+/g, "");
export const normEmail = (e?: string) => (e || "").trim().toLowerCase();
export const normPhone = (p?: string) => (p || "").replace(/\D/g, "").slice(-10);

export function couponLabel(c: Pick<CouponRow, "discount_type" | "discount_value">): string {
  return c.discount_type === "percent" ? `${c.discount_value}% off` : `₹${c.discount_value.toLocaleString("en-IN")} off`;
}

function allowedList(c: CouponRow): string[] {
  return (c.allowed_emails || "")
    .split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/** Validates a coupon for a given booking. Returns the coupon or an error message for the guest. */
export async function checkCoupon(
  exec: Exec,
  code: string,
  ctx: { eventId: string; tierId: string; qty: number; email: string; phone: string },
): Promise<{ coupon?: CouponRow; error?: string }> {
  const r = await exec.execute({ sql: `SELECT * FROM coupons WHERE code = ?`, args: [code] });
  const c = plain<CouponRow>(r.rows)[0];
  if (!c || !c.active) return { error: "That code isn't valid. Check the spelling and try again." };
  const now = new Date().toISOString();
  if (c.starts_at && c.starts_at > now) return { error: "That code isn't active yet." };
  if (c.ends_at && c.ends_at < now) return { error: "That code has expired." };
  if (c.event_id && c.event_id !== ctx.eventId) return { error: "That code is for a different event." };
  if (c.tier_id && c.tier_id !== ctx.tierId) return { error: "That code doesn't apply to this pass." };
  if (ctx.qty < Number(c.min_qty || 1)) return { error: `That code needs at least ${c.min_qty} passes in one booking.` };

  const list = allowedList(c);
  if (list.length) {
    if (!ctx.email && !ctx.phone) return { error: "This code is reserved for specific people. Add your email and phone first." };
    const phoneOk = ctx.phone && list.some((x) => normPhone(x) === ctx.phone && ctx.phone.length === 10);
    if (!list.includes(ctx.email) && !phoneOk) return { error: "This code is reserved for someone else." };
  }

  const live = `(status = 'paid' OR (status = 'pending' AND hold_until > ?))`;
  if (c.max_uses != null) {
    const used = await exec.execute({ sql: `SELECT COUNT(*) AS n FROM bookings WHERE coupon_id = ? AND ${live}`, args: [c.id, now] });
    if (Number(used.rows[0].n) >= Number(c.max_uses)) return { error: "That code has been fully used." };
  }
  if (c.per_person_limit != null && (ctx.email || ctx.phone)) {
    const used = await exec.execute({
      sql: `SELECT COUNT(*) AS n FROM bookings WHERE coupon_id = ? AND ${live} AND (lower(email) = ? OR (? <> '' AND substr(replace(replace(replace(phone,' ',''),'-',''),'+',''), -10) = ?))`,
      args: [c.id, now, ctx.email, ctx.phone, ctx.phone],
    });
    if (Number(used.rows[0].n) >= Number(c.per_person_limit)) return { error: "You've already used this code." };
  }
  return { coupon: { ...c, discount_value: Number(c.discount_value) } };
}

export async function quote(input: QuoteInput, exec?: Exec): Promise<Quote> {
  const e: Exec = exec ?? (await db());
  const base: Quote = { ok: false, unit: 0, subtotal: 0, discount: 0, total: 0 };
  const tiers = await tierViews(input.eventId, e);
  const tier = tiers.find((t) => t.id === input.tierId);
  if (!tier) return { ...base, error: "Choose a pass." };
  const qty = Math.floor(Number(input.qty) || 0);
  if (qty < 1) return { ...base, tier, error: "Choose how many passes you need." };
  const bundle = input.eventId === "ev_sleigh";
  if (bundle && input.qty !== tier.max_per_booking) return { ...base, error: "Guest count changed. Refresh and select your pass again." };
  const units = bundle ? 1 : qty;
  if (qty > tier.max_per_booking) return { ...base, tier, error: `You can book up to ${tier.max_per_booking} passes at a time.` };
  if (tier.state !== "on_sale") return { ...base, tier, error: "This pass isn't on sale right now." };
  if (units > tier.remaining) return { ...base, tier, error: `Only ${tier.remaining} left in this pass.` };

  const unit = tier.price;
  const floor = input.eventId === "ev_road" ? 6999 * qty : 0;
  const subtotal = unit * units;
  if (subtotal < floor) return { ...base, tier, error: "This price needs to be checked by the team." };
  const out: Quote = { ok: true, tier, unit, subtotal, discount: 0, total: subtotal };

  const code = normCode(input.code);
  if (code) {
    const res = await checkCoupon(e, code, {
      eventId: input.eventId,
      tierId: tier.id,
      qty,
      email: normEmail(input.email),
      phone: normPhone(input.phone),
    });
    if (res.error || !res.coupon) return { ...out, couponError: res.error };
    const c = res.coupon;
    const requested =
      c.discount_type === "percent" ? Math.round((subtotal * Math.min(100, c.discount_value)) / 100) : Math.min(subtotal, c.discount_value);
    const discount = Math.min(requested, subtotal - floor);
    if (requested && !discount) return { ...out, couponError: "This pass is already at the ₹6,999 minimum. Clear the code to continue." };
    out.discount = discount;
    out.total = subtotal - discount;
    out.coupon = { id: c.id, code: c.code, label: discount < requested ? "Limited to the ₹6,999 minimum per guest" : couponLabel(c), kind: c.kind, owner: c.owner_name };
  }
  return out;
}
