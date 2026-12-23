"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { policyVersion } from "@/lib/upi";
import { sleighSlug } from "@/lib/launch";
import { inr } from "@/lib/format";
import { partyGuest, type PartyOffer } from "@/lib/sleigh";
import s from "./sleigh.module.css";

const prefix = (i:number) => i ? "guest"+(i+1)+"_" : "";
const heading = (i:number) => i===0 ? "Your details" : i===1 ? "Plus one details" : "Guest "+(i+1)+" details";

function EarlyBirdTimer({ends, onExpire}: {ends:string; onExpire:(value:string)=>void}) {
  const [seconds,setSeconds] = useState<number | null>(null);
  useEffect(() => {
    const deadline = Date.parse(ends);
    if (!Number.isFinite(deadline)) return;
    let timer: number;
    function tick() {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) {
        onExpire(ends);
        window.clearInterval(timer);
      }
    }
    timer = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(timer);
  }, [ends, onExpire]);

  if (seconds === null) return null;
  if (!seconds) return <small className={s.availability}>Early Bird has ended</small>;
  const time = [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
    .map(n => String(n).padStart(2,"0")).join(":");
  return <small className={s.availability}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 12l4 2"/>
      <path className={s.hand} d="M12 12V5"/>
    </svg>
    <time role="timer" dateTime={ends}>{time}</time> left
  </small>;
}

function GuestFields({index}: {index:number}) {
  const id=prefix(index);
  return <section className={s.guest}>
    <h3>{heading(index)}</h3>
    <div className={s.fields}>
      <label>Full name<input name={id+"name"} autoComplete={index?"off":"name"} minLength={2} maxLength={100} required /></label>
      <label>Instagram username<input name={id+"profile"} placeholder="@username" autoCapitalize="none" maxLength={31} required /></label>
      <label>WhatsApp number<input name={id+"phone"} type="tel" autoComplete={index?"off":"tel"} maxLength={24} required /></label>
      <label>Email<input name={id+"email"} type="email" autoComplete={index?"off":"email"} maxLength={254} required /></label>
      <label>Gender<select name={id+"gender"} defaultValue="" required><option value="" disabled>Select</option><option>Male</option><option>Female</option><option>Other</option></select></label>
      <label>Age<input name={id+"age"} type="number" min="1" max="120" inputMode="numeric" required /></label>
    </div>
    {([["santa","Joining Secret Santa?"],["stay","Joining the after-dark party & stay?"]] as const).map(([name,text])=>
      <fieldset key={name}><legend>{text}</legend>
        {["Yes","No"].map(v=><label key={v}><input type="radio" name={id+name} value={v} required />{v}</label>)}
      </fieldset>)}
  </section>;
}

export default function Registration({offers}: {offers:PartyOffer[]}) {
  const form = useRef<HTMLFormElement>(null);
  const request = useRef(0);
  const router = useRouter();
  const [selected, select] = useState(offers[0]);
  const offer = offers.find(o=>o.id===selected.id) ?? offers[0];
  const [expiredEnd, setExpiredEnd] = useState("");
  const expired = (pass:PartyOffer) => pass.id==="tier_sleigh_early" && pass.saleEnds===expiredEnd;
  const [code,setCode] = useState("");
  const [discount,setDiscount] = useState(0);
  const [checking,setChecking] = useState(false);
  const [couponError,setCouponError] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [submitted,setSubmitted] = useState(false);
  const total = offer.price-discount;

  function reset(value="") {
    request.current++;
    setCode(value.toUpperCase());
    setChecking(false);
    setCouponError("");
    setError("");
    setDiscount(0);
  }
  useEffect(() => {
    if (expiredEnd) router.refresh();
  }, [expiredEnd,router]);
  useEffect(() => {
    if (offer.id !== selected.id || offer.price !== selected.price) {
      select(offer);
      reset();
      setError("Pass availability changed. Check your pass and total before continuing.");
    }
  }, [offer,selected]);
  async function apply(value:string) {
    const normalized=value.trim().toUpperCase();
    reset(normalized);
    if (!normalized) return setCouponError("Enter a code first.");
    const id=request.current;
    const data=new FormData(form.current!);
    setChecking(true);
    try {
      const res=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({eventSlug:sleighSlug,tierId:offer.id,qty:offer.guests,code:normalized,
          phone:data.get("phone"),email:data.get("email")})});
      const result=await res.json();
      if (id!==request.current) return;
      if (!result.ok || result.couponError || !result.coupon) return setCouponError(result.couponError || result.error || "Invalid coupon.");
      if (result.subtotal!==offer.price) return setCouponError("Price changed. Refresh to see the latest offers.");
      setDiscount(result.discount);
    } catch {
      if (id===request.current) setCouponError("Couldn’t check this code. Try again.");
    } finally {
      if (id===request.current) setChecking(false);
    }
  }
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || checking) return;
    if (code.trim() && !discount) return setError("Apply the code or clear it to continue.");
    const data=new FormData(e.currentTarget);
    const guests=[];
    for(let i=0;i<offer.guests;i++) {
      const guest=partyGuest(Object.fromEntries(["name","phone","profile","email","age","gender","santa","stay"].map(key=>[key,data.get(prefix(i)+key)])));
      if(!guest) return setError(heading(i)+" — check the name, WhatsApp number, Instagram username and email.");
      guests.push(guest);
    }
    setBusy(true);
    setError("");
    try {
      const response=await fetch("/api/bookings",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...guests[0],companions:guests.slice(1),consent:data.get("consent"),code:discount?code:"",
          eventSlug:sleighSlug,tierId:offer.id,qty:offer.guests,platform:"Instagram",policy:policyVersion,
          expectedTotal:total,expectedDue:total,plan:"full"}),
      });
      const result=await response.json();
      if(result.ok && result.ref) {
        if(result.status==="review") return setSubmitted(true);
        window.location.assign("/booking/"+encodeURIComponent(result.ref));
        return;
      }
      if (result.field==="code") reset(code);
      setError(result.error || "Please check your details.");
    } catch {
      setError("Couldn’t open payment. Check your connection and try again.");
    }
    setBusy(false);
  }
  if(submitted) return <p role="status">Registration received. Your code covers the full amount. We’ll review the profiles and follow up on WhatsApp.</p>;
  return <form ref={form} onChange={e=>{
    if ((checking || couponError) && e.target instanceof HTMLInputElement && ["email","phone"].includes(e.target.name)) reset(code);
  }} method="post" onSubmit={submit} className={s.form}>
    <fieldset className={s.offers} disabled={busy}>
      <legend>Choose your pass</legend>
      {offers.map(o=><label key={o.id}>
        <input type="radio" name="offer" disabled={expired(o)} value={o.id} checked={offer.id===o.id} onChange={()=>{select(o);reset();}}/>
        <span>{o.name}<small>{o.guests} {o.guests===1?"guest":"guests"}{o.description && " · "+o.description}</small>
          {o.id==="tier_sleigh_early" && o.saleEnds && <EarlyBirdTimer ends={o.saleEnds} onExpire={setExpiredEnd}/>}
        </span>
        <b>{inr(o.price)}</b>
      </label>)}
    </fieldset>
    <div className={s.codes}>
      <label htmlFor="coupon">Coupon or referral code</label>
      {offer.coupons.length>0 && <div>{offer.coupons.map(c=><button type="button" key={c.code} disabled={busy} onClick={()=>apply(c.code)}>{c.code} · {c.label}</button>)}</div>}
      <div>
        <input id="coupon" placeholder="Enter code" value={code} maxLength={30} disabled={busy}
          onChange={e=>reset(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();apply(code);}}}/>
        {discount>0 ? <button type="button" disabled={busy} onClick={()=>reset()}>Remove</button> :
          <button type="button" disabled={busy || checking} onClick={()=>apply(code)}>{checking?"Checking…":"Apply"}</button>}
      </div>
      {couponError && <p role="alert">{couponError}</p>}
      {discount>0 && <p role="status">{code} applied · You save {inr(discount)}</p>}
    </div>
    {Array.from({length:offer.guests},(_,index)=><GuestFields key={index} index={index}/>)}
    <dl className={s.summary} aria-live="polite">
      <dt>{offer.name}</dt><dd>{inr(offer.price)}</dd>
      <dt>Discount</dt><dd>{discount>0?"−":""}{inr(discount)}</dd>
      <dt>Total payable</dt><dd>{inr(total)}</dd>
    </dl>
    <label className={s.accept}><input type="checkbox" name="consent" value="yes" required/>
      <span>I agree to profile review and the <a href="#terms" onClick={() => {
        document.querySelectorAll<HTMLDetailsElement>("#terms, #cancellation").forEach(item => { item.open = true; });
      }}>refund and cancellation terms</a>. The team will use these details to verify payment and coordinate entry.</span>
    </label>
    {error && <p role="alert">{error}</p>}
    <button className={s.register} type="submit" disabled={busy || checking || expired(offer)}>{expired(offer)?"Early Bird has ended":busy?"Please wait…":total?"Continue to payment →":"Submit for review →"}</button>
  </form>;
}
