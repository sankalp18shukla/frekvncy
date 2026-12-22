import { q } from "./db";
import { tierViews } from "./events";
import { couponLabel } from "./pricing";
import type { CouponRow } from "./types";
import type { PartyOffer } from "./sleigh";

export async function partyOffers(eventId: string): Promise<PartyOffer[]> {
  const now = new Date().toISOString();
  // Only unrestricted discount codes are advertised. Private and referral codes can still be entered.
  const [tiers, codes] = await Promise.all([
    tierViews(eventId),
    q<Pick<CouponRow,"code"|"discount_type"|"discount_value"|"tier_id"|"min_qty">>(
      `SELECT code,discount_type,discount_value,tier_id,min_qty FROM coupons c
       WHERE active=1 AND kind='coupon' AND trim(allowed_emails)=''
         AND (event_id IS NULL OR event_id=?)
         AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>=?)
         AND (max_uses IS NULL OR max_uses > (SELECT COUNT(*) FROM bookings b WHERE b.coupon_id=c.id
              AND (b.status='paid' OR (b.status='pending' AND b.hold_until>?))))
       ORDER BY code`, [eventId,now,now,now]),
  ]);
  return tiers.filter(t=>t.state==="on_sale").map(t=>({
    id:t.id, name:t.name, description:t.description, price:t.price, guests:t.max_per_booking, saleEnds:t.sale_ends,
    coupons:codes.filter(c=>(!c.tier_id || c.tier_id===t.id) && c.min_qty<=t.max_per_booking)
      .map(c=>({code:c.code,label:couponLabel(c)})),
  }));
}
