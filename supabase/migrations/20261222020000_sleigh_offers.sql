ALTER TABLE frekvncy.bookings ADD COLUMN IF NOT EXISTS additional_guests text;
UPDATE frekvncy.tiers SET name='Solo Pass'
WHERE id='tier_sleigh' AND name='Christmas pass';

-- For this event each tier is a package. One booking consumes one package.
INSERT INTO frekvncy.tiers (id,event_id,name,description,price,quantity,sort,active,max_per_booking,sale_ends)
VALUES
('tier_sleigh_duo','ev_sleigh','Duo Pass','Bring a friend',2499,2147483647,1,1,2,'2026-12-25T18:30:00.000Z'),
('tier_sleigh_squad','ev_sleigh','Squad Pass','Bring your crew',4499,2147483647,2,0,3,'2026-12-25T18:30:00.000Z')
ON CONFLICT (id) DO NOTHING;

-- Public offers apply to Sleigh only. Preserve any existing code settings.
INSERT INTO frekvncy.coupons (id,code,kind,discount_type,discount_value,event_id,active)
VALUES ('cp_sleigh10','FREKVNCY10','coupon','percent',10,'ev_sleigh',1),
       ('cp_sleigh200','EARLY200','coupon','flat',200,'ev_sleigh',1)
ON CONFLICT DO NOTHING;
