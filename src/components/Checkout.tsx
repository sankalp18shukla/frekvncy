"use client";

import { advanceAvailable, dueNow, policyVersion } from "@/lib/upi";
import Roll from "./Roll";
import { socialLink, socialPlatforms, whatsappNumber } from "@/lib/application";
import { useCallback, useEffect, useRef, useState } from "react";

export interface PublicTier {
  id: string;
  name: string;
  description: string;
  price: number;
  state: string;
  label: string;
  remaining: number;
  max: number;
}

interface QuoteRes {
  remaining: number;
  ok: boolean;
  error?: string;
  couponError?: string;
  unit: number;
  subtotal: number;
  discount: number;
  total: number;
  coupon: { code: string; label: string; kind: string; owner: string } | null;
}

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function Checkout({ eventSlug, tiers }: { eventSlug: string; tiers: PublicTier[] }) {
  const [consent, setConsent] = useState(false);
  const [plan, setPlan] = useState<"full" | "deposit">("full");
  const [allowAdvance, setAllowAdvance] = useState(false);
  useEffect(() => {
    const enabled = eventSlug === "one-for-the-road" && advanceAvailable();
    setAllowAdvance(enabled);
    if (enabled) setPlan("deposit");
  }, [eventSlug]);
  const [submitted, setSubmitted] = useState(false);
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (submitted) {
      receipt.current?.focus({ preventScroll: true });
      receipt.current?.scrollIntoView({ block: "center" });
    }
  }, [submitted]);
  const firstOpen = tiers.find((t) => t.state === "on_sale");
  const [tierId, setTierId] = useState(firstOpen?.id ?? "");
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState({ name: "", email: "", phone: "", profile: "", platform: "Instagram", city: "" });
  const [meals, setMeals] = useState<string[]>([]);
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState(""); // applied code
  const [q, setQ] = useState<QuoteRes | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ msg: string; field?: string } | null>(null);
  const reqId = useRef(0);

  const tier = tiers.find((t) => t.id === tierId);
  const max = tier ? Math.min(tier.max, tier.remaining) : 1;

  const total = q?.ok ? q.total : (tier?.price ?? 0) * qty;
  const amount = dueNow({ total, qty, payment_plan: plan });
  const preview = socialLink(form.profile, form.platform);
  const complete = form.name.trim().length >= 2 && !!whatsappNumber(form.phone) &&
    !!preview && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) &&
    Array.from({ length: qty }, (_, i) => meals[i]).every(Boolean);
  const fetchQuote = useCallback(
    async (c: string) => {
      if (!tierId) return null;
      const id = ++reqId.current;
      try {
        const res = await fetch("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventSlug, tierId, qty, code: c, email: form.email, phone: form.phone }),
        });
        const data = (await res.json()) as QuoteRes;
        if (id === reqId.current) setQ(data);
        return data;
      } catch {
        if (id === reqId.current) setError({ msg: "Couldn’t check the price. Please try again." });
        return null;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eventSlug, tierId, qty, code ? form.email : "", code ? form.phone : ""],
  );

  useEffect(() => {
    setQ(null);
    const h = setTimeout(() => fetchQuote(code), code ? 350 : 0);
    return () => { clearTimeout(h); reqId.current++; };
  }, [fetchQuote, code]);

  useEffect(() => {
    if (qty > max) setQty(Math.max(1, max));
  }, [max, qty]);

  if (!firstOpen) {
    return (
      <div className="closed">
        <p>
          <b style={{ color: "var(--chalk)" }}>Passes aren&apos;t on sale right now.</b> Every pass is either sold or held for someone paying. Held passes come back
          if payment doesn&apos;t arrive, so check again later or write to us to join the waitlist.
        </p>
      </div>
    );
  }

  function applyCode() {
    const c = codeInput.trim().toUpperCase();
    if (!c) return;
    setError(null);
    if (c === code) void fetchQuote(c);
    else setCode(c);
  }
  function removeCode() {
    setQ(null);
    setError(null);
    setCode("");
    setCodeInput("");
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!whatsappNumber(form.phone)) return setError({ msg: "Enter your WhatsApp number with country code if outside India.", field: "phone" });
    if (!socialLink(form.profile, form.platform)) return setError({ msg: "Enter your social username without a profile URL.", field: "profile" });
    if (codeInput.trim() && (!code || !q?.coupon || !q.ok)) {
      setError({ msg: "Apply your code or clear it to continue.", field: "code" });
      return;
    }
    if (!consent || !complete || !q?.ok) return;
    setBusy(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventSlug, tierId, qty, meals: meals.slice(0, qty), code, expectedTotal: q.total, expectedDue: amount, policy: policyVersion, plan, ...form }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError({ msg: data.error, field: data.field });
        setBusy(false);
        fetchQuote(code);
        return;
      }
      if (data.status === "pending") {
        window.location.assign("/booking/" + encodeURIComponent(data.ref));
        return;
      }
      setSubmitted(true);
    } catch {
      setError({ msg: "We couldn't reach the server. Check your connection and try again." });
      setBusy(false);
    }
  }

  if (submitted) return (
    <div ref={receipt} className="checkout" tabIndex={-1} role="status">
      <h3>Application received</h3>
      <p>Your discount covers the full amount. Our team will review your profile and send your pass on WhatsApp if approved.</p>
    </div>
  );

  const fieldErr = (f: string) => (error?.field === f ? " err" : "");

  return (
    <form className="checkout" onSubmit={submit}>
      <h3 className="wide">Choose your pass</h3>
      <fieldset className="tiers">
        <legend className="sr-only">Pass type</legend>
        {tiers.map((t) => {
          const open = t.state === "on_sale";
          const left = tierId === t.id && q?.ok ? q.remaining : t.remaining;
          const low = left <= 5;
          return (
            <label className="tier" key={t.id}>
              <input type="radio" name="tier" value={t.id} checked={tierId === t.id} disabled={!open} onChange={() => setTierId(t.id)} />
              <span className="tier-name">{t.name}</span>
              <span className="tier-price">{inr(t.price)}</span>
              <span className="tier-desc">{t.description}</span>
              <span className={`tier-state${!open ? " off" : low ? " low" : ""}`}>
                {open ? `${low ? "Only " : ""}${left} ticket${left === 1 ? "" : "s"} left` : t.label}
              </span>
            </label>
          );
        })}
      </fieldset>

      <div className="field">
        <label id="qty-label">How many passes</label>
        <div className="qty" role="group" aria-labelledby="qty-label">
          <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} disabled={qty <= 1} aria-label="One fewer pass">
            −
          </button>
          <output aria-live="polite">{qty}</output>
          <button type="button" onClick={() => setQty((n) => Math.min(max, n + 1))} disabled={qty >= max} aria-label="One more pass">
            +
          </button>
        </div>
        {qty > 1 && <span className="hint">We&apos;ll ask for your friends&apos; names after approval.</span>}
      </div>

      <div className="row2">
        <div className={`field${fieldErr("name")}`}>
          <label htmlFor="ck-name">Full name</label>
          <input id="ck-name" autoComplete="name" value={form.name} onChange={set("name")} required />
        </div>
        <div className={`field${fieldErr("phone")}`}>
          <label htmlFor="ck-phone">Phone (WhatsApp)</label>
          <input id="ck-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} required />
        </div>
      </div>
      <div className={`field${fieldErr("email")}`}>
        <label htmlFor="ck-email">Email</label>
        <input id="ck-email" type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
        <span className="hint">We’ll use this for trip updates.</span>
      </div>
      <div className="row2">
        <div className={`field${fieldErr("profile")}`}>
          <label htmlFor="ck-profile">Social username (required)</label>
          <input id="ck-profile" required maxLength={101} value={form.profile} onChange={set("profile")}
            placeholder="@username" autoCapitalize="none" spellCheck={false} />
          <span className="hint">For group safety checks only. We won’t post your username publicly.</span>
          {form.profile.trim() && (<>
            <label className="ck-platform">
              Platform
              <select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>
                {Object.keys(socialPlatforms).map(platform => <option key={platform}>{platform}</option>)}
              </select>
            </label>
            {preview && <a className="ul hint" target="_blank" rel="noopener noreferrer" href={preview}>Preview profile ↗</a>}
          </>)}
        </div>
        <div className="field">
          <label htmlFor="ck-city">City (optional)</label>
          <input id="ck-city" autoComplete="address-level2" value={form.city} onChange={set("city")} />
        </div>
      </div>

      {Array.from({ length: qty }, (_, i) => (
        <fieldset className="meal-choice" key={i} disabled={busy}>
          <legend>Meal preference{qty > 1 ? ` · Guest ${i + 1}` : ""} <span>Required</span></legend>
          <div>
            {["veg", "nonveg"].map(option => (
              <label key={option}>
                <input type="radio" name={`meal-${i}`} value={option} required checked={meals[i] === option}
                  onChange={() => setMeals(previous => { const next = [...previous]; next[i] = option; return next; })} />
                {option === "veg" ? "Veg" : "Non-veg"}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className={`field${fieldErr("code")}`}>
        {!q?.coupon && <label htmlFor="ck-code">Discount or referral code (optional)</label>}
        {code && q?.coupon ? (
          <div className="msg ok" role="status">
            <b>{q.coupon.code}</b> applied, {q.coupon.label}
            {q.coupon.kind === "referral" && q.coupon.owner ? `, referred by ${q.coupon.owner}` : ""}.{" "}
            <button type="button" onClick={removeCode} style={{ background: "none", border: 0, textDecoration: "underline", cursor: "pointer", color: "inherit", padding: 0 }}>
              Remove
            </button>
          </div>
        ) : (
          <>
            <div className="code-row">
              <input
                id="ck-code"
                value={codeInput}
                onChange={(e) => {
                  setCode("");
                  setQ(null);
                  setError(null);
                  setCodeInput(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCode();
                  }
                }}
                autoComplete="off"
                placeholder="e.g. FRIEND10"
              />
              <button className="btn small" type="button" onClick={applyCode} disabled={!codeInput.trim()}>
                <Roll arrow={false}>Apply</Roll>
              </button>
            </div>
            {code && q?.couponError && (
              <div className="msg bad" role="alert">
                {q.couponError}
              </div>
            )}
          </>
        )}
      </div>


      <div className="summary" aria-live="polite">
        <div>
          <span>
            {tier?.name} × {qty}
          </span>
          <span>{inr((tier?.price ?? 0) * qty)}</span>
        </div>
        {q?.coupon && q.discount > 0 && (
          <div className="disc">
            <span>{q.coupon.code} · {q.coupon.label}</span>
            <span>−{inr(q.discount)}</span>
          </div>
        )}
        <div className="total">
          <span>Total</span>
          <span>{inr(q?.ok ? q.total : (tier?.price ?? 0) * qty)}</span>
        </div>
      </div>

      {allowAdvance && <fieldset className="pay-plan">
        <legend>When would you like to pay?</legend>
        <label className="pay-choice">
          <input type="radio" name="plan" checked={plan === "deposit"} onChange={() => setPlan("deposit")} />
          <span><b>Reserve with {inr(2000 * qty)} now</b><br />₹2,000 per guest · {inr(total - 2000 * qty)} due 26–27 Dec</span>
        </label>
        <label className="pay-choice">
          <input type="radio" name="plan" checked={plan === "full"} onChange={() => setPlan("full")} />
          <span>Pay the full {inr(total)} now</span>
        </label>
      </fieldset>}
      <label className="policy-check">
        <input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} />
        <span>I’m 21 or older and agree to the <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy &amp; Refund Policy</a>, including profile and ID checks, team cancellation discretion and refund terms.</span>
      </label>

      {(error || (q && !q.ok && q.error)) && (
        <div className="msg bad" role="alert">
          {error?.msg || q?.error}
        </div>
      )}

      <button className="btn" type="submit" disabled={busy || !tier || !q?.ok || !consent || !complete}>
        <Roll>{busy ? "Please wait…" : q?.total === 0 ? "Submit application" : "Continue to payment"}</Roll>
      </button>
      <p className="fine">Full refund within 24 hours if your profile is declined during initial review or seats fill before confirmation.</p>
      <p className="fine">We’ll hold your passes for 15 minutes. After paying, enter your payer UPI ID and 12-digit UTR.</p>
    </form>
  );
}
