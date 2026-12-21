import { q, q1 } from "./db";
import { companions } from "./sleigh";
import { entryToken } from "./verify-pass";

export type Guest = {
  reference: string;
  name: string;
  qty: number;
  tier: string;
  checkedIn: string | null;
};

export type ScanResult =
  | { status: "invalid" | "wrong-event" }
  | { status: "accepted" | "duplicate"; reference: string; name: string; qty: number; checkedIn: string };

export async function guestList(eventId: string) {
  // Keep the private ticket links and QR credentials out of the roster.
  const rows = await q<Guest & {additional_guests:string|null}>(
    `SELECT substr(b.ref,1,12) AS reference, b.name, b.additional_guests, b.qty, t.name AS tier, b.checked_in_at AS "checkedIn"
     FROM bookings b JOIN tiers t ON t.id=b.tier_id
     JOIN events e ON e.id=b.event_id WHERE b.event_id=? AND e.published=1 AND e.ticketing=1 AND b.status='paid' ORDER BY lower(b.name), b.ref`, [eventId]
  );
  return rows.map(({additional_guests,...g})=>({
    ...g, name:[g.name,...companions({additional_guests}).map(guest=>guest.name)].join(" · ")
  }));
}

export async function admit(eventId: string, qr: unknown): Promise<ScanResult> {
  const token = entryToken(qr);
  if (!token) return { status: "invalid" };
  type Arrival = Pick<Guest, "reference" | "name" | "qty"> & { checkedIn: string };
  // Only the first scanner can update the row, even when two phones scan together.
  const accepted = await q1<Arrival>(
    `UPDATE bookings SET checked_in_at=?
     WHERE event_id=? AND event_id IN (SELECT id FROM events WHERE published=1 AND ticketing=1) AND COALESCE(pass_token,id)=? AND status='paid' AND checked_in_at IS NULL
     RETURNING substr(ref,1,12) AS reference, name, qty, checked_in_at AS "checkedIn"`,
    [new Date().toISOString(), eventId, token]
  );
  if (accepted) return { status: "accepted", ...accepted };
  const previous = await q1<Arrival & { event_id: string }>(
    `SELECT event_id, substr(ref,1,12) AS reference, name, qty, checked_in_at AS "checkedIn"
     FROM bookings WHERE COALESCE(pass_token,id)=? AND status='paid'`, [token]
  );
  if (!previous) return { status: "invalid" };
  if (previous.event_id !== eventId) return { status: "wrong-event" };
  if (!previous.checkedIn) return { status: "invalid" };
  const { reference, name, qty, checkedIn } = previous;
  return { status: "duplicate", reference, name, qty, checkedIn };
}
