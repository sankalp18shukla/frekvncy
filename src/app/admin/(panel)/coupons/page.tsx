import Link from "next/link";
import { couponStats } from "@/lib/admin-data";
import { q } from "@/lib/db";
import { listEvents } from "@/lib/events";
import { inr } from "@/lib/format";
import { couponLabel } from "@/lib/pricing";
import type { TierRow } from "@/lib/types";
import { deleteCoupon, toggleCoupon } from "../../actions";
import CouponForm from "./CouponForm";
import Flash from "../Flash";

export default async function CouponsAdmin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const [coupons, events, tiers] = await Promise.all([
    couponStats(),
    listEvents({ includeDrafts: true }),
    q<TierRow & { event_title: string }>(`SELECT t.*, e.title AS event_title FROM tiers t JOIN events e ON e.id = t.event_id ORDER BY e.starts_on DESC, t.sort`),
  ]);
  const totalDiscount = coupons.reduce((s, c) => s + c.discount_given, 0);
  const totalRevenue = coupons.reduce((s, c) => s + c.revenue, 0);

  return (
    <>
      <h1>Codes and referrals</h1>
      <p className="sub">
        Referral codes belong to a person, so you can see who brought whom. Discount codes are for promotions. Codes can be limited by total uses, uses per
        person, specific people, an event, a pass or dates.
      </p>
      <Flash sp={searchParams} />

      <details className="card add" open={coupons.length === 0}>
        <summary className="b">New code</summary>
        <CouponForm events={events} tiers={tiers} />
      </details>

      <div className="grid g3">
        <div className="card stat">
          <b>{coupons.filter((c) => c.active).length}</b>
          <span>Active codes</span>
        </div>
        <div className="card stat">
          <b>{inr(totalRevenue)}</b>
          <span>Revenue from code bookings</span>
        </div>
        <div className="card stat">
          <b>{inr(totalDiscount)}</b>
          <span>Discount given</span>
        </div>
      </div>

      <div className="card scroll">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Owner</th>
              <th>Offer</th>
              <th>Limits</th>
              <th className="num">Used</th>
              <th className="num">Passes</th>
              <th className="num">Discount given</th>
              <th className="num">Revenue</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => {
              const people = (c.allowed_emails || "").split(/[\s,;]+/).filter(Boolean).length;
              const limits = [
                c.max_uses != null ? `${c.max_uses} total` : null,
                c.per_person_limit != null ? `${c.per_person_limit} per person` : null,
                people ? `${people} ${people === 1 ? "person" : "people"} only` : null,
                c.event_title,
                c.tier_name,
                c.ends_at ? `until ${new Date(c.ends_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : null,
              ].filter(Boolean);
              return (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/coupons/${c.id}`}>
                      <b>{c.code}</b>
                    </Link>{" "}
                    {c.kind === "referral" && <span className="pill ref">referral</span>} {!c.active && <span className="pill off">off</span>}
                  </td>
                  <td>{c.owner_name || <span className="muted">—</span>}</td>
                  <td>{couponLabel(c)}</td>
                  <td className="tiny">{limits.length ? limits.join(", ") : "Anyone, unlimited"}</td>
                  <td className="num">
                    {c.paid_bookings}
                    {c.max_uses != null ? ` / ${c.max_uses}` : ""}
                    {c.pending_bookings > 0 && <div className="tiny">+{c.pending_bookings} held</div>}
                  </td>
                  <td className="num">{c.paid_passes}</td>
                  <td className="num">{inr(c.discount_given)}</td>
                  <td className="num">{inr(c.revenue)}</td>
                  <td>
                    <div className="actions" style={{ justifyContent: "end" }}>
                      <Link className="b light sm" href={`/admin/coupons/${c.id}`}>
                        Edit
                      </Link>
                      <form action={toggleCoupon}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="b light sm" type="submit">
                          {c.active ? "Switch off" : "Switch on"}
                        </button>
                      </form>
                      <form action={deleteCoupon}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="b danger sm" type="submit">
                          Delete
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {coupons.length === 0 && <p className="muted">No codes yet. Create your first one above.</p>}
      </div>
    </>
  );
}
