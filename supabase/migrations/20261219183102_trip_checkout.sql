ALTER TABLE frekvncy.bookings
  ADD COLUMN IF NOT EXISTS policy_accepted_at text,
  ADD COLUMN IF NOT EXISTS policy_version text,
  ADD COLUMN IF NOT EXISTS payment_plan text,
  ADD COLUMN IF NOT EXISTS advance_verified_at text,
  ADD COLUMN IF NOT EXISTS advance_receipt text;
