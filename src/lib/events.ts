import { cache } from "react";
import { q, q1 } from "./db";
import type { EventRow, TierRow, TierView, TierState } from "./types";
import type { InArgs, Row } from "@libsql/client";

export type Exec = { execute(stmt: { sql: string; args: InArgs }): Promise<{rows:Row[]}> };

type RawEvent = Omit<EventRow, "details"> & { details: string };

function parseEvent(e: RawEvent): EventRow {
  let details = {};
  try {
    details = JSON.parse(e.details || "{}");
  } catch {
    details = {};
  }
  // Older seeds used the villa listing for this cover while rendering the bus artwork.
  const legacy = e.id==="ev_road" && e.cover_image.endsWith("7c5c7400-9456-414b-8365-5e6d5d2f8f96.jpeg?im_w=1200");
  return { ...e, cover_image:legacy?"/media/bus-road.webp":e.cover_image, details } as EventRow;
}

/** Today's date in India, as YYYY-MM-DD. */
export function todayIST(): string {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function isUpcoming(e: Pick<EventRow, "starts_on" | "ends_on">): boolean {
  return (e.ends_on || e.starts_on) >= todayIST();
}

export async function listEvents(opts: { includeDrafts?: boolean } = {}): Promise<EventRow[]> {
  const rows = await q<RawEvent>(
    `SELECT * FROM events ${opts.includeDrafts ? "" : "WHERE published = 1"} ORDER BY starts_on DESC`,
  );
  return rows.map(parseEvent);
}

export const getEventBySlug = cache(async function getEventBySlug(slug: string, includeDrafts = false): Promise<EventRow | null> {
  const r = await q1<RawEvent>(
    `SELECT * FROM events WHERE slug = ? ${includeDrafts ? "" : "AND published = 1"}`,
    [slug],
  );
  return r ? parseEvent(r) : null;
});

export async function getEventById(id: string): Promise<EventRow | null> {
  const r = await q1<RawEvent>(`SELECT * FROM events WHERE id = ?`, [id]);
  return r ? parseEvent(r) : null;
}

/** Tiers for an event with live sold / held / remaining counts and sale state. */
export async function tierViews(eventId: string, exec?: Exec): Promise<TierView[]> {
  const now = new Date().toISOString();
  const run = async <T>(sql: string, args: InArgs) =>
    exec ? ((await exec.execute({ sql, args })).rows as unknown as T[]) : q<T>(sql, args);

  const tiers = (await run<TierRow>(`SELECT * FROM tiers WHERE event_id = ? ORDER BY sort, price`, [eventId])).map(
    (t) => ({ ...t, price: Number(t.price), quantity: Number(t.quantity), sort: Number(t.sort), active: Number(t.active), waits_for_previous: Number(t.waits_for_previous), max_per_booking: Number(t.max_per_booking) }),
  );
  // Christmas stock is measured in packages. The booking qty counts people at the door.
  const units = eventId === "ev_sleigh" ? "1" : "qty";
  const counts = await run<{ tier_id: string; sold: number; held: number }>(
    `SELECT tier_id,
            COALESCE(SUM(CASE WHEN status = 'paid' THEN ${units} ELSE 0 END), 0) AS sold,
            COALESCE(SUM(CASE WHEN status = 'pending' AND hold_until > ? THEN ${units} ELSE 0 END), 0) AS held
       FROM bookings WHERE event_id = ? GROUP BY tier_id`,
    [now, eventId],
  );
  const byTier = new Map(counts.map((c) => [c.tier_id, { sold: Number(c.sold), held: Number(c.held) }]));

  const views: TierView[] = [];
  for (const t of tiers) {
    const c = byTier.get(t.id) ?? { sold: 0, held: 0 };
    const remaining = Math.max(0, t.quantity - c.sold - c.held);
    let state: TierState = "on_sale";
    if (!t.active) state = "paused";
    else if (remaining <= 0) state = "sold_out";
    else if (t.sale_starts && t.sale_starts > now) state = "not_started";
    else if (t.sale_ends && t.sale_ends <= now) state = "ended";
    else if (t.waits_for_previous && views.some((v) => v.state === "on_sale" && (eventId !== "ev_sleigh" || v.max_per_booking === t.max_per_booking))) state = "waiting";
    views.push({ ...t, ...c, remaining, state });
  }
  return views;
}

export function stateLabel(t: TierView): string {
  switch (t.state) {
    case "on_sale":
      return t.remaining <= 10 ? `${t.remaining} left` : "On sale";
    case "sold_out":
      return t.held > 0 ? "All held, check back soon" : "Sold out";
    case "not_started":
      return "Not on sale yet";
    case "ended":
      return "Sale ended";
    case "waiting":
      return "Opens after early bird";
    case "paused":
      return "Unavailable";
  }
}
