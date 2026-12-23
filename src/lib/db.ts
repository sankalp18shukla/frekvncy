import { previewOnly } from "./launch";
import { createClient, type InArgs, type Row } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import type { EventDetails } from "./types";

import { postgresDb } from "./postgres";

export type Statement = string | {sql:string;args:InArgs};
type Execute = (statement:Statement)=>Promise<{rows:Row[]}>;
export interface Database {
  // Managed Postgres uses migrations and a runtime role without DDL rights.
  migrated?: boolean;
  execute:Execute;
  batch(stmts:Statement[],mode:"write"):Promise<unknown>;
  transaction(mode:"write"):Promise<{execute:Execute;commit():Promise<void>;rollback():Promise<void>}>;
}

const url = previewOnly ? ":memory:" : process.env.SUPABASE_DB_URL || process.env.DATABASE_URL || "file:./data/frekvncy.db";

declare global {
  // eslint-disable-next-line no-var
  var __frekDb: { url:string; client: Database; ready: Promise<void> } | undefined;
}

export function newId(prefix = ""): string {
  return prefix + randomBytes(8).toString("hex");
}

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS scanner_limits (bucket INTEGER PRIMARY KEY, window_start INTEGER NOT NULL, attempts INTEGER NOT NULL)",
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    tagline TEXT NOT NULL DEFAULT '',
    kind TEXT NOT NULL DEFAULT 'House party',
    starts_on TEXT NOT NULL,
    ends_on TEXT,
    time_label TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT 'Lucknow',
    venue TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    layout TEXT NOT NULL DEFAULT 'standard',
    published INTEGER NOT NULL DEFAULT 1,
    ticketing INTEGER NOT NULL DEFAULT 0,
    details TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS tiers (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0,
    sale_starts TEXT,
    sale_ends TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    waits_for_previous INTEGER NOT NULL DEFAULT 0,
    max_per_booking INTEGER NOT NULL DEFAULT 4
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    kind TEXT NOT NULL DEFAULT 'coupon',
    owner_name TEXT NOT NULL DEFAULT '',
    owner_contact TEXT NOT NULL DEFAULT '',
    discount_type TEXT NOT NULL DEFAULT 'percent',
    discount_value INTEGER NOT NULL,
    max_uses INTEGER,
    per_person_limit INTEGER,
    allowed_emails TEXT NOT NULL DEFAULT '',
    event_id TEXT,
    tier_id TEXT,
    min_qty INTEGER NOT NULL DEFAULT 1,
    starts_at TEXT,
    ends_at TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    ref TEXT NOT NULL UNIQUE,
    event_id TEXT NOT NULL,
    tier_id TEXT NOT NULL,
    qty INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    city TEXT NOT NULL DEFAULT '',
    instagram TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    unit_price INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    coupon_id TEXT,
    coupon_code TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    payment_method TEXT NOT NULL DEFAULT 'manual',
    razorpay_order_id TEXT,
    razorpay_payment_id TEXT,
    hold_until TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    paid_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS bookings_tier ON bookings(tier_id, status)`,
  `CREATE INDEX IF NOT EXISTS bookings_coupon ON bookings(coupon_id, status)`,
];

async function seed(client: Database) {
  const r = await client.execute("SELECT COUNT(*) AS n FROM events");
  if (Number(r.rows[0].n) > 0) return;

  const airbnb = (path: string) => `https://a0.muscache.com/im/pictures/hosting/${path}?im_w=1200`;
  const expeditionDetails: EventDetails = {
    stayName: "Chaaya Neer Villa, Nishola",
    stayUrl: "https://www.airbnb.co.in/rooms/1743409918847592357",
    stayNote:
      "Photos are from the property's Airbnb listing. Room allocation and final arrangements are confirmed with the host and shared with registered guests.",
    lineup: "Mugdha Roy",
    includes: [
      "Road trip from Lucknow and back",
      "Two nights at the villa",
      "Live DJ set on the road",
      "Private New Year's Eve house party",
    ],
    itinerary: [
      {
        date: "30 Dec",
        title: "The road",
        place: "Lucknow to Bhimtal",
        body: "We leave Lucknow together. Mugdha plays a live set on the way, with games, a few unplanned stops and a car full of people who were strangers at breakfast. We reach the hills by evening, check in and settle into the quiet.",
      },
      {
        date: "31 Dec",
        title: "The last night of 2026",
        place: "The villa, Bhimtal",
        body: "A slow day to explore the property, play, wander and talk. When it gets dark the villa becomes our party: electronic music, DJ sessions, food, dancing and a countdown together. Bonfire, if the property allows on the night.",
      },
      {
        date: "1 Jan",
        title: "First light",
        place: "Bhimtal to Lucknow",
        body: "Wake up to mountain air, take the morning slowly, check out and stop at a few views on the way down. We're back in Lucknow by night with a camera roll full of the trip.",
      },
    ],
    faq: [
      { q: "Can I come on my own?", a: "Yes. Most people do. FREKVNCY is built around meeting people offline, and the road trip is the easiest place to start." },
      { q: "What's the difference between early bird and standard?", a: "Same trip, same everything. Early bird passes are ₹6,999 and there are only a few of them. When they're gone, passes are ₹7,999." },
      { q: "Is transport included?", a: "The trip from Lucknow to Bhimtal and back is part of the plan. Exact vehicles and pickup points are shared with confirmed guests." },
      { q: "How is my place confirmed?", a: "Scan the UPI QR at checkout and submit your payer UPI ID and 12-digit UTR. We’ll check your profile and payment before sending your entry pass on WhatsApp." },
      { q: "Can I use a friend's code?", a: "Yes. Enter it at checkout. Referral and discount codes apply to the pass price, and some codes are limited to specific people or a set number of uses." },
      { q: "What if I can't make it?", a: "Write to us as early as you can. Passes can be transferred to a friend before the trip; refunds depend on how close to the date you cancel." },
    ],
    gallery: [
      { src: airbnb("Hosting-1743409918847592357/original/3d88bc7c-7e59-4ca6-919f-a640f8356a9e.jpeg"), alt: "Exterior of Chaaya Neer Villa in Nishola", caption: "The villa" },
      { src: airbnb("Hosting-1743409918847592357/original/cf5acb0b-20ad-4351-8557-b765eaa56a84.jpeg"), alt: "The wooded valley seen from inside the villa", caption: "The valley view" },
      { src: airbnb("Hosting-1743409918847592357/original/88748d7b-c724-411d-96b4-4d0f3c72a4ca.jpeg"), alt: "A bedroom with timber furnishings at the villa", caption: "Inside the villa" },
      { src: airbnb("Hosting-1724667170594964450/original/ebc047bb-8e97-43b4-8f1b-cc765455e20b.jpeg"), alt: "A bedroom at the villa", caption: "Rooms" },
      { src: airbnb("Hosting-1724667170594964450/original/73104982-5495-4f43-a573-290716dc35ed.jpeg"), alt: "Outdoor seating area at the villa", caption: "Outside" },
    ],
  };

  const evs = [
    {
      id: "ev_road", slug: "one-for-the-road", title: "One for the road", tagline: "Take the long way into 2027.",
      kind: "Expedition", starts_on: "2026-12-30", ends_on: "2027-01-01", time_label: "Three days",
      city: "Lucknow to Bhimtal", venue: "Chaaya Neer Villa, Bhimtal",
      summary: "A three-day road trip from Lucknow into the Kumaon hills, with a live DJ set on the way and a private New Year's Eve house party at a villa in Bhimtal.",
      description: "Forget the crowded club and the same countdown. This year the journey is the party. We're driving from Lucknow into the Kumaon hills for three days of music, mountain air and people you haven't met yet, ending 2026 at a private villa with our own party.",
      cover_image: airbnb("Hosting-1743409918847592357/original/7c5c7400-9456-414b-8365-5e6d5d2f8f96.jpeg"),
      layout: "expedition", ticketing: 1, details: expeditionDetails,
    },
    {
      id: "ev_sunset", slug: "sunset-session", title: "Sunset session", tagline: "An evening that started in daylight.",
      kind: "Sunset session", starts_on: "2026-12-06", ends_on: null, time_label: "Golden hour onwards",
      city: "Lucknow", venue: "Shared with guests",
      summary: "Music from golden hour into the night, with the people who showed up for the sky and stayed for each other.",
      description: "An open-air evening that began with the sunset and ran long after it.",
      cover_image: "", layout: "standard", ticketing: 0, details: {},
    },
    {
      id: "ev_thx", slug: "thxgiving-26", title: "THXGIVING '26", tagline: "A toast to the beautifully lost.",
      kind: "House party", starts_on: "2026-11-21", ends_on: null, time_label: "7 PM onwards",
      city: "Lucknow", venue: "Ashiana, Lucknow",
      summary: "A night for connections, unexpected friendships and the people who make life interesting.",
      description: "A toast to the beautifully lost. A night celebrating connections, unexpected friendships and the people who make life interesting.",
      cover_image: "", layout: "standard", ticketing: 0, details: {},
    },
    {
      id: "ev_diwali", slug: "diwali-house-party", title: "Diwali house party", tagline: "Lights, music and a room full of new faces.",
      kind: "House party", starts_on: "2026-11-07", ends_on: null, time_label: "Evening",
      city: "Lucknow", venue: "Private venue",
      summary: "A private festive gathering for music, conversation, games and unexpected connections.",
      description: "A private festive gathering for music, conversations, games and unexpected connections.",
      cover_image: "", layout: "standard", ticketing: 0, details: {},
    },
  ];

  const stmts = evs.map((e) => ({
    sql: `INSERT INTO events (id, slug, title, tagline, kind, starts_on, ends_on, time_label, city, venue, summary, description, cover_image, layout, published, ticketing, details)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`,
    args: [e.id, e.slug, e.title, e.tagline, e.kind, e.starts_on, e.ends_on, e.time_label, e.city, e.venue, e.summary, e.description, e.cover_image, e.layout, e.ticketing, JSON.stringify(e.details)] as InArgs,
  }));
  stmts.push(
    {
      sql: `INSERT INTO tiers (id, event_id, name, description, price, quantity, sort, active, waits_for_previous, max_per_booking) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      args: ["tier_road_early", "ev_road", "Early bird", "The first few passes, at the lowest price.", 6999, 5, 0, 1, 0, 4],
    },
    {
      sql: `INSERT INTO tiers (id, event_id, name, description, price, quantity, sort, active, waits_for_previous, max_per_booking) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      args: ["tier_road_std", "ev_road", "Standard", "Opens when early bird passes are gone.", 7999, 25, 1, 1, 1, 4],
    },
  );
  await client.batch(stmts.map(stmt=>({...stmt, sql:stmt.sql+" ON CONFLICT DO NOTHING"})), "write");
}

function init(): { url:string; client: Database; ready: Promise<void> } {
  if (url.startsWith("file:")) {
    const path = url.slice(5);
    const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : ".";
    mkdirSync(dir, { recursive: true });
  }
  const client: Database = /^postgres(ql)?:/.test(url) ? postgresDb(url) : createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
  const ready = (async () => {
    if (!client.migrated) {
      await client.batch(SCHEMA, "write");
      const pg = /^postgres(ql)?:/.test(url);
      const columns = pg ? [] : (await client.execute("PRAGMA table_info(bookings)")).rows;
      for (const column of ["draft_upi","draft_utr","additional_guests","guest_age","guest_gender","secret_santa","after_dark","refund_upi","payment_plan", "policy_accepted_at", "policy_version", "advance_verified_at", "advance_receipt", "meals", "pass_token", "refunded_at", "payment_undone_at", "checked_in_at"]) {
        if (!columns.some(c => c.name === column)) {
          await client.execute(`ALTER TABLE bookings ADD COLUMN ${pg ? "IF NOT EXISTS " : ""}${column} TEXT`);
        }
      }
      await client.execute("CREATE UNIQUE INDEX IF NOT EXISTS booking_pass_token ON bookings(pass_token)");
    }
    await seed(client);
    if (!client.migrated) await client.batch([
      `INSERT INTO events (id,slug,title,kind,starts_on,time_label,city,venue,summary,cover_image,published,ticketing)
VALUES ('ev_sleigh','sleigh-the-frequency','Sleigh the Frequency','Christmas party','2026-12-25','7 PM onwards','','Shared on WhatsApp after confirmation','Secret Santa, an open mic and a DJ set by Mugdha.','/media/sleigh/poster.webp',1,1)
ON CONFLICT (id) DO NOTHING`,
      `INSERT INTO tiers (id,event_id,name,description,price,quantity,max_per_booking,sort,waits_for_previous,sale_ends)
VALUES ('tier_sleigh_early','ev_sleigh','Early Bird','Food and refreshments included',1099,2147483647,1,-1,0,'2026-12-23T06:30:00.000Z'),
('tier_sleigh','ev_sleigh','Normal','Food and refreshments included',1699,2147483647,1,0,1,'2026-12-25T06:30:00.000Z')
ON CONFLICT (id) DO NOTHING`,
      `INSERT INTO tiers (id,event_id,name,description,price,quantity,sort,active,max_per_booking,sale_ends)
VALUES
('tier_sleigh_duo','ev_sleigh','Duo Pass','Bring a friend',2499,2147483647,1,1,2,'2026-12-25T18:30:00.000Z'),
('tier_sleigh_squad','ev_sleigh','Squad Pass','Bring your crew',4499,2147483647,2,0,3,'2026-12-25T18:30:00.000Z')
ON CONFLICT (id) DO NOTHING`,
    ], "write");
  })();
  return { url, client, ready };
}

export async function db(): Promise<Database> {
  if (globalThis.__frekDb?.url !== url) globalThis.__frekDb = init();
  const connection = globalThis.__frekDb;
  try {
    await connection.ready;
    return connection.client;
  } catch (error) {
    if (globalThis.__frekDb === connection) globalThis.__frekDb = undefined;
    throw error;
  }
}

/** Convert libsql rows into plain objects. */
export function plain<T>(rows: Row[]): T[] {
  return rows.map((r) => {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(r)) {
      const v = r[k as keyof Row];
      o[k] = typeof v === "bigint" ? Number(v) : v;
    }
    return o as T;
  });
}

export async function q<T>(sql: string, args: InArgs = []): Promise<T[]> {
  const c = await db();
  const r = await c.execute({ sql, args });
  return plain<T>(r.rows);
}

export async function q1<T>(sql: string, args: InArgs = []): Promise<T | null> {
  return (await q<T>(sql, args))[0] ?? null;
}

export async function run(sql: string, args: InArgs = []) {
  const c = await db();
  return c.execute({ sql, args });
}
