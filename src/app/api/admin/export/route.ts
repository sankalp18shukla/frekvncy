import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { bookingState, listBookings } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const u = new URL(req.url);
  const rows = await listBookings({ event: u.searchParams.get("event") || "", status: u.searchParams.get("status") || "", q: u.searchParams.get("q") || "", limit: 2000 });
  const head = ["ref", "created_at", "status", "event", "pass", "qty", "name", "email", "phone", "social_profile", "meals", "city", "code", "unit_price", "subtotal", "discount", "total", "payment_method", "paid_at", "payment_undone_at", "refunded_at", "checked_in_at", "payment_plan", "advance_verified_at", "advance_receipt", "policy_version", "policy_accepted_at", "notes"];
  const lines = rows.map((b) =>
    [b.ref, b.created_at, bookingState(b), b.event_title, b.tier_name, b.qty, b.name, b.email, b.phone, b.instagram, b.meals, b.city, b.coupon_code, b.unit_price, b.subtotal, b.discount, b.total, b.payment_method, b.paid_at, b.payment_undone_at, b.refunded_at, b.checked_in_at, b.payment_plan, b.advance_verified_at, b.advance_receipt, b.policy_version, b.policy_accepted_at, b.notes]
      .map(cell)
      .join(","),
  );
  return new NextResponse([head.join(","), ...lines].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="frekvncy-bookings.csv"` },
  });
}
