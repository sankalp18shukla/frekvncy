export type EventLayout = "standard" | "expedition";

export interface ItineraryDay {
  date: string; // e.g. "30 Dec"
  title: string;
  place: string;
  body: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface EventDetails {
  album?: {src:string;alt:string;caption?:string}[];
  showAlbum?: boolean;
  itinerary?: ItineraryDay[];
  faq?: FaqItem[];
  gallery?: { src: string; alt: string; caption?: string }[];
  stayName?: string;
  stayUrl?: string;
  stayNote?: string;
  lineup?: string;
  includes?: string[];
}

export interface EventRow {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  kind: string;
  starts_on: string; // YYYY-MM-DD
  ends_on: string | null;
  time_label: string;
  city: string;
  venue: string;
  summary: string;
  description: string;
  cover_image: string;
  layout: EventLayout;
  published: number;
  ticketing: number;
  details: EventDetails;
  created_at: string;
}

export interface TierRow {
  id: string;
  event_id: string;
  name: string;
  description: string;
  price: number; // rupees
  quantity: number;
  sort: number;
  sale_starts: string | null; // ISO datetime
  sale_ends: string | null;
  active: number;
  waits_for_previous: number;
  max_per_booking: number;
}

export type TierState = "on_sale" | "sold_out" | "not_started" | "ended" | "waiting" | "paused";

export interface TierView extends TierRow {
  sold: number;
  held: number;
  remaining: number;
  state: TierState;
}

export interface CouponRow {
  id: string;
  code: string;
  kind: "coupon" | "referral";
  owner_name: string;
  owner_contact: string;
  discount_type: "percent" | "flat";
  discount_value: number;
  max_uses: number | null;
  per_person_limit: number | null;
  allowed_emails: string;
  event_id: string | null;
  tier_id: string | null;
  min_qty: number;
  starts_at: string | null;
  ends_at: string | null;
  active: number;
  note: string;
  created_at: string;
}

export type BookingStatus = "review" | "pending" | "paid" | "cancelled" | "refunded";

export interface BookingRow {
  id: string;
  ref: string;
  event_id: string;
  tier_id: string;
  qty: number;
  name: string;
  email: string;
  phone: string;
  city: string;
  instagram: string;
  additional_guests: string | null;
  guest_age: string | null;
  guest_gender: string | null;
  secret_santa: string | null;
  after_dark: string | null;
  draft_upi: string | null;
  draft_utr: string | null;
  refund_upi: string | null;
  meals: string | null;
  notes: string;
  unit_price: number;
  subtotal: number;
  discount: number;
  total: number;
  coupon_id: string | null;
  coupon_code: string | null;
  status: BookingStatus;
  payment_method: "razorpay" | "manual" | "free" | "offline";
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  hold_until: string | null;
  created_at: string;
  paid_at: string | null;
  pass_token: string | null;
  refunded_at: string | null;
  payment_undone_at: string | null;
  checked_in_at: string | null;
  payment_plan: string | null;
  advance_verified_at: string | null;
  advance_receipt: string | null;
  policy_accepted_at: string | null;
  policy_version: string | null;
}
