import { NextResponse } from "next/server";
import { markPaid } from "@/lib/bookings";
import { verifyPayment } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const orderId = String(b.razorpay_order_id || "");
  const paymentId = String(b.razorpay_payment_id || "");
  if (!verifyPayment(orderId, paymentId, String(b.razorpay_signature || ""))) {
    return NextResponse.json({ ok: false, error: "We couldn't verify that payment. If money left your account, message us on WhatsApp with your booking reference." }, { status: 400 });
  }
  await markPaid({ orderId }, paymentId);
  return NextResponse.json({ ok: true });
}
