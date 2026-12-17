import { NextResponse } from "next/server";
import { markPaid } from "@/lib/bookings";
import { verifyWebhook } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

/** Point a Razorpay webhook (events: payment.captured, order.paid) at /api/razorpay/webhook.
 *  It confirms bookings even if the guest closes the tab before returning to the site. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature") || "")) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const evt = JSON.parse(raw);
  const payment = evt?.payload?.payment?.entity;
  const orderId = payment?.order_id || evt?.payload?.order?.entity?.id;
  if (orderId && (evt.event === "payment.captured" || evt.event === "order.paid")) {
    await markPaid({ orderId }, payment?.id);
  }
  return NextResponse.json({ ok: true });
}
