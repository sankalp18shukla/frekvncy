import { scannerAccess } from "@/lib/scanner-auth";
import { admit, guestList } from "@/lib/door";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  if (!await scannerAccess()) return new Response(null, { status: 401, headers });
  const event = new URL(request.url).searchParams.get("event");
  if (!event) return new Response(null, { status: 400, headers });
  return Response.json(await guestList(event), { headers });
}

export async function POST(request: Request) {
  if (!await scannerAccess()) return new Response(null, { status: 401, headers });
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403, headers });
  const body = await request.json().catch(() => null);
  if (typeof body?.event !== "string" || !body.event) return new Response(null, { status: 400, headers });
  return Response.json(await admit(body.event, body.qr), { headers });
}
