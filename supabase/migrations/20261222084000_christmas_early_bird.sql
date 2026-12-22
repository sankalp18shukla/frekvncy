-- Keep the single pass uncapped and controlled by its existing admin toggle.
-- Existing bookings retain their recorded amounts.
UPDATE frekvncy.tiers SET name='Early Bird',price=1099
WHERE id='tier_sleigh' AND event_id='ev_sleigh';

UPDATE frekvncy.coupons SET active=0
WHERE event_id='ev_sleigh' AND code IN ('EARLY200','FREKVNCY10');
