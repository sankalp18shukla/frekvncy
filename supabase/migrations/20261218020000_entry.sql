ALTER TABLE frekvncy.bookings
  ADD COLUMN IF NOT EXISTS pass_token TEXT,
  ADD COLUMN IF NOT EXISTS checked_in_at TEXT,
  ADD COLUMN IF NOT EXISTS refunded_at TEXT,
  ADD COLUMN IF NOT EXISTS payment_undone_at TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS booking_pass_token ON frekvncy.bookings(pass_token);
