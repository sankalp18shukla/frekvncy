import { companions } from "@/lib/sleigh";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { bookingState, incompleteLabel, listBookings } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const raw = String(v ?? "");
  const s = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const u = new URL(req.url);
  const rows = await listBookings({ event: u.searchParams.get("event") || "", status: u.searchParams.get("status") || "", q: u.searchParams.get("q") || "", limit: 2000 });
  const extra = rows.map(companions);
  const keys = ["name","profile","phone","email","gender","age","santa","stay"] as const;
  const indexes = Array.from({length:Math.max(0,...extra.map(list=>list.length))},(_,i)=>i);
  const head = ["ref", "created_at", "status", "event", "pass", "qty", "name", "email", "phone", "social_profile", "meals", "city", "code", "unit_price", "subtotal", "discount", "total", "payment_method", "paid_at", "payment_undone_at", "refunded_at", "checked_in_at", "payment_plan", "advance_verified_at", "advance_receipt", "policy_version", "policy_accepted_at", "notes", "guest_age", "guest_gender", "secret_santa", "after_dark", "refund_upi","incomplete_reason","unverified_upi","unverified_utr",...indexes.flatMap(i=>keys.map(k=>"guest_"+(i+2)+"_"+k))];
  const lines = rows.map((b,row) =>
    [b.ref, b.created_at, bookingState(b), b.event_title, b.tier_name, b.qty, b.name, b.email, b.phone, b.instagram, b.meals, b.city, b.coupon_code, b.unit_price, b.subtotal, b.discount, b.total, b.payment_method, b.paid_at, b.payment_undone_at, b.refunded_at, b.checked_in_at, b.payment_plan, b.advance_verified_at, b.advance_receipt, b.policy_version, b.policy_accepted_at, b.notes, b.guest_age, b.guest_gender, b.secret_santa, b.after_dark, b.refund_upi, incompleteLabel(b), b.draft_upi, b.draft_utr,...indexes.flatMap(i=>keys.map(k=>extra[row][i]?.[k]))]
      .map(cell)
      .join(","),
  );
  return new NextResponse([head.join(","), ...lines].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="frekvncy-bookings.csv"` },
  });
}
