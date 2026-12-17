import { q1 } from "./db";
import { ticketOrigin } from "./ticket";

const tokenPattern = /^(bk_[a-f0-9]{32}|qr_[a-f0-9]{40})$/;

// Scans must be issued entry URLs, never a payment code or an arbitrary link.
export function entryToken(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 512) return null;
  const prefix = new URL("/pass/", ticketOrigin).href;
  if (!value.startsWith(prefix)) return null;
  const token = value.slice(prefix.length);
  return tokenPattern.test(token) ? token : null;
}

interface EntryPass {
  title: string;
  name: string;
  ref: string;
  qty: number;
  starts_on: string;
  ends_on: string | null;
  checked_in_at: string | null;
}

export async function lookupPass(token: string) {
  if (!tokenPattern.test(token)) return null;
  return q1<EntryPass>(
    `SELECT e.title, b.name, substr(b.ref,1,12) AS ref, b.qty, e.starts_on, e.ends_on, b.checked_in_at
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE COALESCE(b.pass_token,b.id) = ? AND b.status = 'paid'`, [token]
  );
}
