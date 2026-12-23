import { q1 } from "@/lib/db";
import { draft, validPayer, validUtr } from "@/lib/upi";

export async function POST(req: Request) {
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      req.headers.get("sec-fetch-site") === "cross-site") return new Response(null,{status:403});
  const body = await req.json().catch(() => null);
  if (typeof body?.ref !== "string" || !/^FRK-[A-Z0-9]{26}$/.test(body.ref) ||
      typeof body.value !== "string") return new Response(null,{status:400});
  const {field,ref} = body;
  const value = body.value.trim();
  if ((field !== "upi" && field !== "utr") ||
      (value && !(field === "upi" ? validPayer(value) : validUtr(value)))) {
    return new Response(null,{status:400});
  }
  // Scope the update to a private booking link. Never overwrite a submitted receipt.
  const column = field === "upi" ? "draft_upi" : "draft_utr";
  const row = await q1(`UPDATE bookings SET ${column}=?
    WHERE ref=? AND notes=? AND status='pending' AND payment_method='manual' AND email<>'' RETURNING id`,
    [value || null, ref, draft]);
  return new Response(null,{status:row ? 204 : 409});
}
