import { previewOnly, roadOnly, roadSlug, sleighSlug } from "@/lib/launch";
import { NextResponse } from "next/server";
import { createBooking } from "@/lib/bookings";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (previewOnly) return NextResponse.json({ok:false,error:"Online booking is coming soon."},{status:503});
  const b = await req.json().catch(() => ({}));
  if (roadOnly && b?.eventSlug !== roadSlug && b?.eventSlug !== sleighSlug) return NextResponse.json({ok:false,error:"Event unavailable."},{status:404});
  if (b?.eventSlug === sleighSlug && b.consent !== "yes") {
    return NextResponse.json({ok:false,error:"Please accept the refund and cancellation terms."},{status:400});
  }
  const res = await createBooking({
    eventSlug: String(b.eventSlug || ""),
    tierId: String(b.tierId || ""),
    qty: Number(b.qty || 1),
    name: String(b.name || ""),
    email: String(b.email || ""),
    phone: String(b.phone || ""),
    city: String(b.city || ""),
    instagram: String(b.profile || ""),
    platform: String(b.platform || "Instagram"),
    meals: b.meals,
    companions: b.companions,
    age: String(b.age || ""),
    gender: String(b.gender || ""),
    santa: String(b.santa || ""),
    stay: String(b.stay || ""),
    expectedTotal: b.expectedTotal,
    policy: b.policy,
    plan: b.plan,
    expectedDue: b.expectedDue,
    code: String(b.code || ""),
  });
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}
