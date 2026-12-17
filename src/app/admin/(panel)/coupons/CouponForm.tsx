import { isoToIstInput } from "@/lib/admin-data";
import type { CouponRow, EventRow, TierRow } from "@/lib/types";
import { saveCoupon } from "../../actions";

export default function CouponForm({ c, events, tiers }: { c?: CouponRow; events: EventRow[]; tiers: (TierRow & { event_title: string })[] }) {
  return (
    <form action={saveCoupon} className="grid">
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <div className="grid g4">
        <label className="f">
          Code <small>leave blank to generate</small>
          <input name="code" defaultValue={c?.code} placeholder="SANKALP10" style={{ textTransform: "uppercase" }} />
        </label>
        <label className="f">
          Type
          <select name="kind" defaultValue={c?.kind ?? "referral"}>
            <option value="referral">Referral (belongs to a person)</option>
            <option value="coupon">Discount code</option>
          </select>
        </label>
        <label className="f">
          Referrer or owner <small>who gets credit</small>
          <input name="owner_name" defaultValue={c?.owner_name} placeholder="Sankalp" />
        </label>
        <label className="f">
          Owner contact <small>optional</small>
          <input name="owner_contact" defaultValue={c?.owner_contact} />
        </label>
      </div>
      <div className="grid g3">
        <label className="f">
          Discount (%)
          <small>{c?.discount_type === "flat" ? "Previously ₹" + c.discount_value + " off. Enter a percentage to convert this code." : "1–100% off the booking total"}</small>
          <span className="percent-input">
            <input name="discount_value" type="number" min={1} max={100} step={1}
              defaultValue={c?.discount_type === "flat" ? "" : c?.discount_value ?? 10} required />
            <span aria-hidden="true">%</span>
          </span>
        </label>
        <label className="f">
          Total uses allowed <small>blank = unlimited</small>
          <input name="max_uses" type="number" min={1} defaultValue={c?.max_uses ?? ""} />
        </label>
        <label className="f">
          Uses per person <small>blank = unlimited</small>
          <input name="per_person_limit" type="number" min={1} defaultValue={c ? (c.per_person_limit ?? "") : 1} />
        </label>
      </div>
      <label className="f">
        Only these people can use it <small>emails or phone numbers, one per line. Leave blank for anyone.</small>
        <textarea name="allowed_emails" defaultValue={c?.allowed_emails} style={{ minHeight: 70 }} placeholder={"friend@gmail.com\n9876543210"} />
      </label>
      <div className="grid g4">
        <label className="f">
          Event
          <select name="event_id" defaultValue={c?.event_id ?? ""}>
            <option value="">Any event</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </label>
        <label className="f">
          Pass
          <select name="tier_id" defaultValue={c?.tier_id ?? ""}>
            <option value="">Any pass</option>
            {tiers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.event_title}: {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="f">
          Valid from <small>optional</small>
          <input name="starts_at" type="datetime-local" defaultValue={isoToIstInput(c?.starts_at ?? null)} />
        </label>
        <label className="f">
          Valid until <small>optional</small>
          <input name="ends_at" type="datetime-local" defaultValue={isoToIstInput(c?.ends_at ?? null)} />
        </label>
      </div>
      <div className="grid g4">
        <label className="f">
          Minimum passes in booking
          <input name="min_qty" type="number" min={1} defaultValue={c?.min_qty ?? 1} />
        </label>
        <label className="f" style={{ gridColumn: "span 2" }}>
          Internal note
          <input name="note" defaultValue={c?.note} />
        </label>
        <label className="check" style={{ alignSelf: "end", paddingBottom: 10 }}>
          <input type="checkbox" name="active" defaultChecked={c ? Boolean(c.active) : true} /> Active
        </label>
      </div>
      <div>
        <button className="b" type="submit">
          {c ? "Save code" : "Create code"}
        </button>
      </div>
    </form>
  );
}
