import QRCode from "qrcode";
import sharp from "sharp";
import { isAdmin } from "@/lib/auth";
import { q1 } from "@/lib/db";
import { dateRange } from "@/lib/format";
import { ticketOrigin } from "@/lib/ticket";

export const dynamic = "force-dynamic";

function label(s: string) {
  const value = s.length > 32 ? s.slice(0, 31) + "…" : s;
  return value.replace(/[\u0000-\u001f]/g, "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return new Response(null, { status: 401 });
  const { id } = await params;
  const b = await q1<{ ref:string; name:string; title:string; qty:number; starts_on:string; ends_on:string|null }>(
    `SELECT b.ref,b.name,b.qty,e.title,e.starts_on,e.ends_on FROM bookings b
     JOIN events e ON e.id=b.event_id WHERE COALESCE(b.pass_token,b.id)=? AND b.status='paid'`, [id]);
  if (!b) return new Response(null, { status: 404 });
  const ref = b.ref.slice(0,12);
  const qr = await QRCode.toBuffer(`${ticketOrigin}/pass/${id}`, { margin:4, width:640, errorCorrectionLevel:"M" });
  const ticket = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200">
    <rect width="900" height="1200" fill="#330d1a"/>
    <rect x="36" y="36" width="828" height="1128" rx="24" fill="#fff5e7"/>
    <g font-family="sans-serif" text-anchor="middle" fill="#401324">
      <text x="450" y="114" font-size="26" letter-spacing="7">FREKVNCY</text>
      <text x="450" y="198" font-size="48" font-family="serif">${label(b.title)}</text>
      <text x="450" y="250" font-size="26">${label(dateRange(b.starts_on,b.ends_on))}</text>
      <text x="450" y="998" font-size="38" font-weight="bold">${label(b.name)}</text>
      <text x="450" y="1060" font-size="28">Admit ${b.qty}  ·  ${ref}</text>
      <text x="450" y="1120" font-size="21" letter-spacing="3">SCAN AT ENTRY</text>
    </g></svg>`);
  const png = await sharp(ticket).composite([{ input: qr, left:130, top:298 }]).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: {
    "Content-Type":"image/png", "Content-Disposition": `attachment; filename="${ref}-pass.png"`,
    "Cache-Control":"private, no-store",
  } });
}
