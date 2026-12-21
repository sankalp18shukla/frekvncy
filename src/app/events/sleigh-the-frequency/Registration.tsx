"use client";

import { useState, type FormEvent } from "react";
import { policyVersion } from "@/lib/upi";
import { sleighSlug } from "@/lib/launch";
import { socialLink, whatsappNumber } from "@/lib/application";
import s from "./sleigh.module.css";

export default function Registration({ price }: { price: number }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (!whatsappNumber(String(data.phone))) return setError("Check your WhatsApp number.");
    if (!socialLink(String(data.profile))) return setError("Enter your Instagram username, without a link.");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/bookings", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({...data, eventSlug:sleighSlug, tierId:"tier_sleigh", qty:1,
          platform:"Instagram", policy:policyVersion, expectedTotal:price, expectedDue:price, plan:"full"}),
      });
      const result = await response.json();
      if (result.ok && result.ref) {
        window.location.assign("/booking/" + encodeURIComponent(result.ref));
        return;
      }
      setError(result.error || "Please check your details.");
    } catch {
      setError("Couldn’t open payment. Check your connection and try again.");
    }
    setBusy(false);
  }

  return <form method="post" onSubmit={submit} className={s.form}>
    <div className={s.fields}>
      <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>
      <label>Instagram username<input name="profile" placeholder="@username" autoCapitalize="none" maxLength={31} required /></label>
      <label>WhatsApp number<input name="phone" type="tel" autoComplete="tel" maxLength={24} required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label>Gender<select name="gender" defaultValue="" required><option value="" disabled>Select</option><option>Male</option><option>Female</option><option>Other</option></select></label>
      <label>Age<input name="age" type="number" min="1" max="120" inputMode="numeric" required /></label>
    </div>
    {([["santa","Joining Secret Santa?"],["stay","Joining the after-dark party & stay?"]] as const).map(([name,text])=>
      <fieldset key={name}><legend>{text}</legend>
        {["Yes","No"].map(v=><label key={v}><input type="radio" name={name} value={v} required />{v}</label>)}
      </fieldset>)}
    <label className={s.accept}><input type="checkbox" name="consent" value="yes" required/>
      <span>I agree to profile review and the <a href="#terms">refund and cancellation terms</a>. The team will use my details to verify payment and coordinate entry.</span>
    </label>
    {error && <p role="alert">{error}</p>}
    <button className={s.register} disabled={busy}>{busy ? "Opening payment…" : "Continue to payment →"}</button>
  </form>;
}
