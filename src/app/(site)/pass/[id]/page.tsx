import { q1 } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { dateRange, dateTime } from "@/lib/format";
import { checkIn } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pass verification", robots: { index: false }, referrer: "no-referrer" as const };

export default async function VerifyPass({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^(bk_[a-f0-9]{32}|qr_[a-f0-9]{40})$/.test(id)) notFound();
  const admin = await isAdmin();
  const pass = await q1<{ title: string; name: string; ref: string; qty: number; starts_on: string; ends_on: string | null; checked_in_at: string | null }>(
    `SELECT e.title, b.name, b.ref, b.qty, e.starts_on, e.ends_on, b.checked_in_at FROM bookings b
     JOIN events e ON e.id = b.event_id WHERE COALESCE(b.pass_token,b.id) = ? AND b.status = 'paid'`, [id]
  );
  return <section className="sec center" style={{ paddingTop: 140 }}>
    <article className="ticket">
      <div className="ticket-top">
        <span className="pill">Entry check</span>
        <h1>{!pass ? "Invalid pass" : pass.checked_in_at ? "Already checked in" : "Valid pass"}</h1>
        {pass?.checked_in_at && <p>{dateTime(pass.checked_in_at)} IST</p>}
      </div>
      {pass && <div className="ticket-body">
        <strong>{pass.title} · {dateRange(pass.starts_on, pass.ends_on)}</strong>
        <div>{pass.ref.slice(0, 12)} · {pass.qty} {pass.qty === 1 ? "guest" : "guests"}</div>
        {admin && <strong>{pass.name}</strong>}
        {admin && !pass.checked_in_at && <form action={checkIn}>
          <input type="hidden" name="token" value={id} />
          <button type="submit" className="btn">Check in {pass.qty} {pass.qty === 1 ? "guest" : "guests"}</button>
        </form>}
      </div>}
    </article>
  </section>;
}
