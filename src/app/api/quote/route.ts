import { previewOnly, roadOnly, roadSlug } from "@/lib/launch";
import { NextResponse } from "next/server";
import { getEventBySlug } from "@/lib/events";
import { quote } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (previewOnly) return NextResponse.json({ok:false,error:"Online booking is coming soon."},{status:503});
  const body = await req.json().catch(() => ({}));
  if (roadOnly && body?.eventSlug !== roadSlug) return NextResponse.json({ok:false,error:"Event unavailable."},{status:404});
  const event = await getEventBySlug(String(body.eventSlug || ""));
  if (!event || !event.ticketing) return NextResponse.json({ ok: false, error: "Passes for this event aren't on sale." }, { status: 404 });
  const qt = await quote({
    eventId: event.id,
    tierId: String(body.tierId || ""),
    qty: Number(body.qty || 1),
    code: String(body.code || ""),
    email: String(body.email || ""),
    phone: String(body.phone || ""),
  });
  return NextResponse.json({
    ok: qt.ok,
    error: qt.error,
    couponError: qt.couponError,
    unit: qt.unit,
    subtotal: qt.subtotal,
    discount: qt.discount,
    total: qt.total,
    coupon: qt.coupon ? { code: qt.coupon.code, label: qt.coupon.label, kind: qt.coupon.kind, owner: qt.coupon.owner } : null,
    remaining: qt.tier?.remaining ?? 0,
  });
}
