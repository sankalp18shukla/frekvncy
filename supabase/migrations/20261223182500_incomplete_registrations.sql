-- Unsubmitted values never count as proof of payment.
ALTER TABLE frekvncy.bookings ADD COLUMN IF NOT EXISTS draft_upi text,
  ADD COLUMN IF NOT EXISTS draft_utr text;
