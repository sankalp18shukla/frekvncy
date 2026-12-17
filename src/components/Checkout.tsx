"use client";

import Roll from "./Roll";
import { useRouter } from "next/navigation";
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
  ok: boolean;
  error?: string;
  couponError?: string;
  unit: number;
  subtotal: number;
  discount: number;
  total: number;
  coupon: { code: string; label: string; kind: string; owner: string } | null;
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open(): void; on(evt: string, cb: (r: unknown) => void): void };
  }
}

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function Checkout({ eventSlug, eventTitle, tiers, online }: { eventSlug: string; eventTitle: string; tiers: PublicTier[]; online: boolean }) {
  const router = useRouter();
  const firstOpen = tiers.find((t) => t.state === "on_sale");
  const [tierId, setTierId] = useState(firstOpen?.id ?? "");
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState({ name: "", email: "", phone: "", instagram: "", city: "", notes: "" });
  const [offer, setOffer] = useState<"offer" | "regular" | "">("");
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState(""); // applied code
  const [q, setQ] = useState<QuoteRes | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ msg: string; field?: string } | null>(null);
  const reqId = useRef(0);

  const tier = tiers.find((t) => t.id === tierId);
  const max = tier ? Math.min(tier.max, tier.remaining) : 1;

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
    if (!offer) {
      setError({ msg: "Choose whether to use an offer.", field: "offer" });
      return;
    }
    if (offer === "offer" && (!code || !q?.coupon || !q.ok)) {
      setError({ msg: "Apply a valid code or select No offer.", field: "code" });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventSlug, tierId, qty, offer, code: offer === "offer" ? code : "", ...form }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError({ msg: data.error, field: data.field });
        setBusy(false);
        fetchQuote(code);
        return;
      }
      if (data.razorpay) {
        const ok = await loadRazorpay();
        if (!ok || !window.Razorpay) {
          setError({ msg: "The payment window couldn't load. Check your connection and try again." });
          setBusy(false);
          return;
        }
        const rz = new window.Razorpay({
          key: data.razorpay.keyId,
          order_id: data.razorpay.orderId,
          amount: data.razorpay.amount,
          currency: "INR",
          name: "FREKVNCY",
          description: `${eventTitle}, ${qty} pass${qty > 1 ? "es" : ""}`,
          prefill: { name: form.name, email: form.email, contact: form.phone },
          theme: { color: "#4a2a57" },
          handler: async (resp: Record<string, string>) => {
            await fetch("/api/bookings/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(resp) });
            router.push(`/booking/${data.ref}`);
          },
          modal: { ondismiss: () => router.push(`/booking/${data.ref}`) },
        });
        rz.open();
        return;
      }
      router.push(`/booking/${data.ref}`);
    } catch {
      setError({ msg: "We couldn't reach the server. Check your connection and try again." });
      setBusy(false);
    }
  }

  const fieldErr = (f: string) => (error?.field === f ? " err" : "");

  return (
    <form className="checkout" onSubmit={submit} noValidate>
      <h3 className="wide">Choose your pass</h3>
      <fieldset className="tiers">
        <legend className="sr-only">Pass type</legend>
        {tiers.map((t) => {
          const open = t.state === "on_sale";
          return (
            <label className="tier" key={t.id}>
              <input type="radio" name="tier" value={t.id} checked={tierId === t.id} disabled={!open} onChange={() => setTierId(t.id)} />
              <span className="tier-name">{t.name}</span>
              <span className="tier-price">{inr(t.price)}</span>
              <span className="tier-desc">{t.description}</span>
              <span className={`tier-state${open ? "" : " off"}`}>{t.label}</span>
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
        {qty > 1 && <span className="hint">We&apos;ll ask for your friends&apos; names after booking.</span>}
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
        <span className="hint">Your pass and trip details go here.</span>
      </div>
      <div className="row2">
        <div className="field">
          <label htmlFor="ck-ig">Instagram (optional)</label>
          <input id="ck-ig" value={form.instagram} onChange={set("instagram")} placeholder="@yourhandle" />
        </div>
        <div className="field">
          <label htmlFor="ck-city">City (optional)</label>
          <input id="ck-city" autoComplete="address-level2" value={form.city} onChange={set("city")} />
        </div>
      </div>

      <fieldset className="offer-choice" disabled={busy}>
        <legend>Do you have an offer? <span>Required</span></legend>
        <div>
          {(["offer", "regular"] as const).map((option) => (
            <label key={option}>
              <input type="radio" name="offer" value={option} required checked={offer === option}
                onChange={() => { removeCode(); setOffer(option); }} />
              {option === "offer" ? "Use a code" : "No offer"}
            </label>
          ))}
        </div>
      </fieldset>
      {offer === "offer" && (
        <div className={`field${fieldErr("code")}`}>
          {!q?.coupon && <label htmlFor="ck-code">Discount or referral code</label>}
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
      )}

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

      {(error || (q && !q.ok && q.error)) && (
        <div className="msg bad" role="alert">
          {error?.msg || q?.error}
        </div>
      )}

      <button className="btn" type="submit" disabled={busy || !tier || (q !== null && !q.ok)}>
        <Roll>{busy ? "Booking…" : online ? `Pay ${inr(q?.ok ? q.total : (tier?.price ?? 0) * qty)}` : "Reserve my pass"}</Roll>
      </button>
      <p className="fine">
        {online
          ? "Payments are handled securely by Razorpay. Your pass is confirmed the moment payment goes through."
          : "Reserve your spot, then follow the payment instructions. Your QR pass appears after the team confirms payment."}
      </p>
    </form>
  );
}
