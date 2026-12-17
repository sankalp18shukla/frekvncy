import { q1 } from "@/lib/db";
import { notFound } from "next/navigation";
import { dateRange } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pass verification", robots: { index: false }, referrer: "no-referrer" as const };

export default async function VerifyPass({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^bk_[a-f0-9]{32}$/.test(id)) notFound();
  const pass = await q1<{ title: string; ref: string; qty: number; starts_on: string; ends_on: string | null }>(
    `SELECT e.title, b.ref, b.qty, e.starts_on, e.ends_on FROM bookings b
     JOIN events e ON e.id = b.event_id WHERE b.id = ? AND b.status = 'paid'`, [id]
  );
  return <section className="sec center" style={{ paddingTop: 140 }}>
    <h1>{pass ? "Payment confirmed" : "Invalid pass"}</h1>
    {pass && <>
      <h2>{pass.title}</h2>
      <p>{dateRange(pass.starts_on, pass.ends_on)}</p>
      <p>{pass.ref.slice(0, 12)} · Admit {pass.qty}</p>
    </>}
  </section>;
}
