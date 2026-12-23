"use server";

import { draft } from "@/lib/upi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { endSession, requireAdmin } from "@/lib/auth";
import { reportPayment, confirmAdvance, approveProfile, makeRef, markPaid, reversePayment } from "@/lib/bookings";
import { ensurePhotos, slots, validPhoto } from "@/lib/photos";
import { db, newId, q1, run } from "@/lib/db";
import { normCode } from "@/lib/pricing";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string, d = 0) => {
  const v = str(f, k);
  return v === "" ? d : Math.round(Number(v));
};
const intOrNull = (f: FormData, k: string) => (str(f, k) === "" ? null : Math.round(Number(str(f, k))));
const bool = (f: FormData, k: string) => (f.get(k) ? 1 : 0);
/** datetime-local value (India time) → ISO string, or null */
const istToIso = (v: string) => (v ? new Date(`${v}:00+05:30`).toISOString() : null);

function back(path: string, msg?: string, bad = false): never {
  revalidatePath("/", "layout");
  const u = new URL(path, "http://x");
  if (msg) u.searchParams.set(bad ? "err" : "ok", msg);
  redirect(u.pathname + u.search);
}

/* ---------------- Auth ---------------- */
export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function savePhotos(f:FormData) {
  await requireAdmin();
  await ensurePhotos();
  const updates=slots.filter(([,id])=>f.has(id)).map(([,id,,fallback])=>{
    const src=str(f,id);
    if(src && !validPhoto(src)) back("/admin/photos","Use an HTTPS or local image URL.",true);
    return !src || src===fallback ? {sql:"DELETE FROM photo_slots WHERE slot=?",args:[id]} :
      {sql:"INSERT INTO photo_slots(slot,src) VALUES(?,?) ON CONFLICT(slot) DO UPDATE SET src=excluded.src",args:[id,src]};
  });
  if(updates.length) await (await db()).batch(updates,"write");
  back("/admin/photos","Website photos saved.");
}

/* ---------------- Events ---------------- */
export async function saveEvent(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const slug = str(f, "slug").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  const path = id ? `/admin/events/${id}` : "/admin/events";
  if (!slug || !str(f, "title") || !str(f, "starts_on")) back(path, "Title, URL slug and start date are required.", true);
  if(str(f,"ends_on") && str(f,"ends_on")<str(f,"starts_on")) back(path,"The end date must be on or after the start date.",true);
  if(str(f,"cover_image") && !validPhoto(str(f,"cover_image"))) back(path,"Invalid cover image URL.",true);
  let details = str(f, "details") || "{}";
  try {
    const parsed=JSON.parse(details);
    if(!parsed || typeof parsed!=="object" || Array.isArray(parsed)) throw Error();
    for(const field of ["album","gallery"]) {
      const images=JSON.parse(str(f,field)||"[]");
      if(!Array.isArray(images)||images.some(i=>!i||typeof i.src!=="string"||!validPhoto(i.src)||typeof i.alt!=="string"||(i.caption!=null&&typeof i.caption!=="string"))) throw Error();
      parsed[field]=images;
    }
    parsed.showAlbum=!!bool(f,"showAlbum");
    details=JSON.stringify(parsed);
  } catch {
    back(path, "Check the image URLs and advanced details. Nothing was saved.", true);
  }
  if(bool(f,"showAlbum")&&!JSON.parse(details).album.length) back(path,"Add a photo before enabling the gallery.",true);
  const clash = await q1<{ id: string }>(`SELECT id FROM events WHERE slug = ? AND id <> ?`, [slug, id]);
  if (clash) back(path, `Another event already uses the URL /events/${slug}.`, true);

  const vals = [
    slug, str(f, "title"), str(f, "tagline"), str(f, "kind") || "House party", str(f, "starts_on"), str(f, "ends_on") || null,
    str(f, "time_label"), str(f, "city"), str(f, "venue"), str(f, "summary"), str(f, "description"), str(f, "cover_image"),
    str(f, "layout") === "expedition" ? "expedition" : "standard", bool(f, "published"), bool(f, "ticketing"), details,
  ];
  if (id) {
    await run(
      `UPDATE events SET slug=?, title=?, tagline=?, kind=?, starts_on=?, ends_on=?, time_label=?, city=?, venue=?, summary=?, description=?, cover_image=?, layout=?, published=?, ticketing=?, details=? WHERE id=?`,
      [...vals, id],
    );
    back(path, "Event saved.");
  }
  const nid = newId("ev_");
  await run(
    `INSERT INTO events (slug, title, tagline, kind, starts_on, ends_on, time_label, city, venue, summary, description, cover_image, layout, published, ticketing, details, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [...vals, nid],
  );
  back(`/admin/events/${nid}`, "Event created. Add passes below if it sells tickets.");
}

export async function deleteEvent(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const n = await q1<{ n: number }>(`SELECT COUNT(*) AS n FROM bookings WHERE event_id = ?`, [id]);
  if (Number(n?.n) > 0) back(`/admin/events/${id}`, "This event has bookings, so it can't be deleted. Unpublish it instead.", true);
  await run(`DELETE FROM tiers WHERE event_id = ?`, [id]);
  await run(`DELETE FROM events WHERE id = ?`, [id]);
  back("/admin/events", "Event deleted.");
}

/* ---------------- Tiers ---------------- */
export async function saveTier(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const eventId = str(f, "event_id");
  const path = `/admin/events/${eventId}`;
  const name = str(f, "name");
  const price = int(f, "price", -1);
  const quantity = eventId === "ev_sleigh" && !str(f,"quantity") ? 2147483647 : int(f, "quantity", -1);
  if (!name || price < 0 || quantity < 0) back(path, "A pass needs a name, a price and a quantity.", true);
  const vals = [
    name, str(f, "description"), price, quantity, int(f, "sort"), istToIso(str(f, "sale_starts")), istToIso(str(f, "sale_ends")),
    bool(f, "active"), bool(f, "waits_for_previous"), Math.max(1, int(f, "max_per_booking", 4)),
  ];
  if (id) {
    await run(
      `UPDATE tiers SET name=?, description=?, price=?, quantity=?, sort=?, sale_starts=?, sale_ends=?, active=?, waits_for_previous=?, max_per_booking=? WHERE id=?`,
      [...vals, id],
    );
    back(path, `${name} saved.`);
  }
  await run(
    `INSERT INTO tiers (name, description, price, quantity, sort, sale_starts, sale_ends, active, waits_for_previous, max_per_booking, id, event_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [...vals, newId("tier_"), eventId],
  );
  back(path, `${name} added.`);
}

export async function deleteTier(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const eventId = str(f, "event_id");
  const n = await q1<{ n: number }>(`SELECT COUNT(*) AS n FROM bookings WHERE tier_id = ?`, [id]);
  if (Number(n?.n) > 0) back(`/admin/events/${eventId}`, "This pass has bookings, so it can't be deleted. Untick 'On sale' to stop selling it.", true);
  await run(`DELETE FROM tiers WHERE id = ?`, [id]);
  back(`/admin/events/${eventId}`, "Pass deleted.");
}

/* ---------------- Coupons ---------------- */
export async function saveCoupon(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const path = id ? `/admin/coupons/${id}` : "/admin/coupons";
  const owner = str(f, "owner_name");
  const value = Number(str(f, "discount_value"));
  const type = str(f, "discount_type") === "flat" ? "flat" : "percent";
  if (!Number.isSafeInteger(value) || value <= 0 || (type === "percent" && value > 100)) back(path, "Enter a discount above zero (and at most 100%).", true);
  let code = normCode(str(f, "code"));
  if (!code) {
    const stem = owner ? owner.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) : "FRK";
    code = stem + (owner ? value : randomBytes(3).toString("hex").toUpperCase());
  }
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) back(path, "Codes use 3–30 letters, numbers, dashes or underscores.", true);
  const clash = await q1<{ id: string }>(`SELECT id FROM coupons WHERE code = ? AND id <> ?`, [code, id]);
  if (clash) back(path, `The code ${code} already exists.`, true);

  const vals = [
    code, str(f, "kind") === "referral" ? "referral" : "coupon", owner, str(f, "owner_contact"), type, value,
    intOrNull(f, "max_uses"), intOrNull(f, "per_person_limit"), str(f, "allowed_emails"),
    str(f, "event_id") || null, str(f, "tier_id") || null, Math.max(1, int(f, "min_qty", 1)),
    istToIso(str(f, "starts_at")), istToIso(str(f, "ends_at")), bool(f, "active"), str(f, "note"),
  ];
  if (id) {
    await run(
      `UPDATE coupons SET code=?, kind=?, owner_name=?, owner_contact=?, discount_type=?, discount_value=?, max_uses=?, per_person_limit=?, allowed_emails=?, event_id=?, tier_id=?, min_qty=?, starts_at=?, ends_at=?, active=?, note=? WHERE id=?`,
      [...vals, id],
    );
    back(path, `${code} saved.`);
  }
  await run(
    `INSERT INTO coupons (code, kind, owner_name, owner_contact, discount_type, discount_value, max_uses, per_person_limit, allowed_emails, event_id, tier_id, min_qty, starts_at, ends_at, active, note, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [...vals, newId("cp_")],
  );
  back("/admin/coupons", `${code} created.`);
}

export async function toggleCoupon(f: FormData) {
  await requireAdmin();
  await run(`UPDATE coupons SET active = 1 - active WHERE id = ?`, [str(f, "id")]);
  back(str(f, "back") || "/admin/coupons");
}

export async function deleteCoupon(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const n = await q1<{ n: number }>(`SELECT COUNT(*) AS n FROM bookings WHERE coupon_id = ?`, [id]);
  if (Number(n?.n) > 0) {
    await run(`UPDATE coupons SET active = 0 WHERE id = ?`, [id]);
    back("/admin/coupons", "That code has been used, so it was switched off instead of deleted (its history stays).");
  }
  await run(`DELETE FROM coupons WHERE id = ?`, [id]);
  back("/admin/coupons", "Code deleted.");
}

/* ---------------- Bookings ---------------- */
export async function bookingAction(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const op = str(f, "op");
  const to = str(f, "back") || "/admin/bookings";
  if (op === "approve" || op === "extend") {
    const error = await approveProfile(id, op === "extend");
    if (error) back(to, error, true);
    back("/admin/bookings?q=" + encodeURIComponent(str(f, "lookup")), op === "approve" ? "Profile approved. Open WhatsApp to contact the guest." : "Hold renewed for 24 hours.");
  }
  const target = "/admin/bookings?q=" + encodeURIComponent(str(f, "lookup"));
  const version = str(f, "version");
  if (op === "record-receipt") {
    if (!bool(f, "checked")) back(target, "Verify the receipt first.", true);
    const row = await q1<{ref:string}>("SELECT ref FROM bookings WHERE id=? AND status='pending' AND notes=? AND email<>''", [id, draft]);
    if (!row) back(target, "This checkout is no longer incomplete.", true);
    const error = await reportPayment(row.ref, str(f,"payerId"), str(f,"utr"), true, "admin");
    if (error) back(target, error === "duplicate" ? "That UTR was already submitted." :
      error === "expired" ? "Checkout changed. Refresh and review." : "Check the payer UPI ID and 12-digit UTR.", true);
    back(target, "Receipt recorded. Review the registration before issuing an entry pass.");
  }
  if (op === "advance") {
    if (!await confirmAdvance(id, version)) back(to, "This advance is no longer available to confirm.", true);
    back(target, "Advance confirmed. Send the guest their private balance link.");
  }
  if (op === "paid") {
    if (!await markPaid({ id, hold: version })) back(to, "Hold changed or expired. Refresh before confirming.", true);
    back(target, "Payment confirmed. Download the entry pass or share it on WhatsApp.");
  }
  if (op === "undo" || op === "refund") {
    if (!await reversePayment(id, version, op)) back(to, "The payment status has changed. Refresh to review it.", true);
    back(target, op === "refund" ? "Refund recorded. The pass is invalid and the seats have been released."
      : "Approval undone. The old pass is invalid. The booking is held for 24 hours.");
  }
  if (op === "cancel") {
    const closed = await q1(`UPDATE bookings SET status = 'cancelled', hold_until = NULL
      WHERE id = ? AND (status IN ('review','pending') OR (status='paid' AND total=0)) RETURNING id`, [id]);
    if (closed) back(to, "Application closed.");
  }
  back(to, "This action is no longer available.", true);
}

export async function checkIn(f: FormData) {
  await requireAdmin();
  const token = str(f, "token");
  if (!/^(qr_[a-f0-9]{40}|bk_[a-f0-9]{32})$/.test(token)) redirect("/admin/bookings");
  await run(`UPDATE bookings SET checked_in_at = ?
    WHERE COALESCE(pass_token,id) = ? AND status = 'paid' AND checked_in_at IS NULL`,
    [new Date().toISOString(), token]);
  revalidatePath("/pass/" + token);
  redirect("/pass/" + token);
}

export async function addOfflineBooking(f: FormData) {
  await requireAdmin();
  const tierId = str(f, "tier_id");
  const tier = await q1<{ id: string; event_id: string; price: number; max_per_booking:number }>(`SELECT id, event_id, price, max_per_booking FROM tiers WHERE id = ?`, [tierId]);
  if (!tier) back("/admin/bookings", "Choose a pass for the booking.", true);
  const qty = Math.max(1, int(f, "qty", 1));
  const name = str(f, "name");
  if (!name) back("/admin/bookings", "Add the guest's name.", true);
  const bundle = tier!.event_id === "ev_sleigh";
  if (bundle && qty !== 1) back("/admin/bookings","Add one Christmas package at a time. Guest count comes from the offer.",true);
  const subtotal = Number(tier!.price) * qty;
  const total = str(f, "total") === "" ? subtotal : Math.max(0, int(f, "total"));
  const code = normCode(str(f, "code"));
  const coupon = code ? await q1<{ id: string }>(`SELECT id FROM coupons WHERE code = ?`, [code]) : null;
  const now = new Date().toISOString();
  await run(
    `INSERT INTO bookings (id, ref, event_id, tier_id, qty, name, email, phone, notes, unit_price, subtotal, discount, total, coupon_id, coupon_code, status, payment_method, paid_at, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'paid','offline',?,?)`,
    ["bk_" + randomBytes(16).toString("hex"), makeRef(), tier!.event_id, tierId, bundle ? tier!.max_per_booking : qty, name, str(f, "email").toLowerCase(), str(f, "phone"), str(f, "notes"),
      Number(tier!.price), subtotal, subtotal - total, total, coupon?.id ?? null, coupon ? code : null, now, now],
  );
  back("/admin/bookings", `Offline booking for ${name} added.`);
}
