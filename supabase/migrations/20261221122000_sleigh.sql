ALTER TABLE frekvncy.bookings
  ADD COLUMN IF NOT EXISTS guest_age text,
  ADD COLUMN IF NOT EXISTS guest_gender text,
  ADD COLUMN IF NOT EXISTS secret_santa text,
  ADD COLUMN IF NOT EXISTS after_dark text,
  ADD COLUMN IF NOT EXISTS refund_upi text;

INSERT INTO frekvncy.events (id,slug,title,kind,starts_on,time_label,city,venue,summary,cover_image,published,ticketing)
VALUES ('ev_sleigh','sleigh-the-frequency','Sleigh the Frequency','Christmas party','2026-12-25','7 PM onwards','','Shared on WhatsApp after confirmation','Secret Santa, an open mic and a DJ set by Mugdha.','/media/sleigh/poster.webp',1,1)
ON CONFLICT (id) DO NOTHING;
-- No capacity was specified. Use the maximum integer stock until an organiser sets a limit.
INSERT INTO frekvncy.tiers (id,event_id,name,description,price,quantity,max_per_booking,sale_ends)
VALUES ('tier_sleigh','ev_sleigh','Christmas pass','Food and refreshments included',1699,2147483647,1,'2026-12-25T18:30:00.000Z')
ON CONFLICT (id) DO NOTHING;
