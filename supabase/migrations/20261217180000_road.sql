-- Provision the road_app login separately with a generated secret before applying.
CREATE SCHEMA IF NOT EXISTS frekvncy;
REVOKE ALL ON SCHEMA frekvncy FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS frekvncy.events (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    tagline TEXT NOT NULL DEFAULT '',
    kind TEXT NOT NULL DEFAULT 'House party',
    starts_on TEXT NOT NULL,
    ends_on TEXT,
    time_label TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT 'Lucknow',
    venue TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    layout TEXT NOT NULL DEFAULT 'standard',
    published INTEGER NOT NULL DEFAULT 1,
    ticketing INTEGER NOT NULL DEFAULT 0,
    details TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text)
  );
CREATE TABLE IF NOT EXISTS frekvncy.tiers (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES frekvncy.events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0,
    sale_starts TEXT,
    sale_ends TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    waits_for_previous INTEGER NOT NULL DEFAULT 0,
    max_per_booking INTEGER NOT NULL DEFAULT 4
  );
CREATE TABLE IF NOT EXISTS frekvncy.coupons (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    kind TEXT NOT NULL DEFAULT 'coupon',
    owner_name TEXT NOT NULL DEFAULT '',
    owner_contact TEXT NOT NULL DEFAULT '',
    discount_type TEXT NOT NULL DEFAULT 'percent',
    discount_value INTEGER NOT NULL,
    max_uses INTEGER,
    per_person_limit INTEGER,
    allowed_emails TEXT NOT NULL DEFAULT '',
    event_id TEXT,
    tier_id TEXT,
    min_qty INTEGER NOT NULL DEFAULT 1,
    starts_at TEXT,
    ends_at TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text)
  );
CREATE TABLE IF NOT EXISTS frekvncy.bookings (
    id TEXT PRIMARY KEY,
    ref TEXT NOT NULL UNIQUE,
    event_id TEXT NOT NULL,
    tier_id TEXT NOT NULL,
    qty INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    city TEXT NOT NULL DEFAULT '',
    instagram TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    unit_price INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    coupon_id TEXT,
    coupon_code TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    payment_method TEXT NOT NULL DEFAULT 'manual',
    razorpay_order_id TEXT,
    razorpay_payment_id TEXT,
    hold_until TEXT,
    created_at TEXT NOT NULL DEFAULT (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')),
    paid_at TEXT
  );
CREATE INDEX IF NOT EXISTS bookings_tier ON frekvncy.bookings(tier_id, status);
CREATE INDEX IF NOT EXISTS bookings_coupon ON frekvncy.bookings(coupon_id, status);
CREATE TABLE IF NOT EXISTS frekvncy.photo_slots (slot TEXT PRIMARY KEY, src TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS frekvncy.photo_files (id TEXT PRIMARY KEY, bytes BYTEA NOT NULL);

GRANT USAGE ON SCHEMA frekvncy TO road_app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA frekvncy TO road_app;
GRANT DELETE ON frekvncy.coupons, frekvncy.photo_slots, frekvncy.tiers, frekvncy.events TO road_app;
ALTER TABLE frekvncy.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON frekvncy.events FOR ALL TO road_app USING (true) WITH CHECK (true);
ALTER TABLE frekvncy.tiers ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON frekvncy.tiers FOR ALL TO road_app USING (true) WITH CHECK (true);
ALTER TABLE frekvncy.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON frekvncy.coupons FOR ALL TO road_app USING (true) WITH CHECK (true);
ALTER TABLE frekvncy.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON frekvncy.bookings FOR ALL TO road_app USING (true) WITH CHECK (true);
ALTER TABLE frekvncy.photo_slots ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON frekvncy.photo_slots FOR ALL TO road_app USING (true) WITH CHECK (true);
ALTER TABLE frekvncy.photo_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON frekvncy.photo_files FOR ALL TO road_app USING (true) WITH CHECK (true);
