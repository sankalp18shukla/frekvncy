-- Keep the live Normal pass and all existing booking references intact.
INSERT INTO frekvncy.tiers (id,event_id,name,description,price,quantity,sort,active,max_per_booking,sale_ends)
SELECT 'tier_sleigh_early',event_id,'Early Bird',description,1099,2147483647,sort-1,1,1,'2026-12-23T06:30:00.000Z'
FROM frekvncy.tiers WHERE id='tier_sleigh' AND event_id='ev_sleigh'
ON CONFLICT (id) DO NOTHING;

UPDATE frekvncy.tiers
SET name=CASE WHEN name='Early Bird' THEN 'Normal' ELSE name END,
    price=CASE WHEN name='Early Bird' THEN 1699 ELSE price END,
    sale_ends=CASE WHEN name='Early Bird' THEN '2026-12-25T06:30:00.000Z' ELSE sale_ends END,
    sale_starts=NULL, waits_for_previous=1
WHERE id='tier_sleigh' AND event_id='ev_sleigh';
