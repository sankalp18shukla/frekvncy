"use client";

import { useEffect, useRef, useState } from "react";
import { payerPattern, validPayer, validUtr } from "@/lib/upi";

function Detail({ booking, field, initial }: {
  booking: string; field: "upi" | "utr"; initial: string | null;
}) {
  const upi = field === "upi";
  const id = upi ? "payerId" : "utr";
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const el = input.current!;
    let last = initial ?? "";
    let timer: number;
    let saving = false;
    let active = true;
    async function save() {
      window.clearTimeout(timer);
      const value = el.value.trim();
      if (saving || value === last || (value && !(upi ? validPayer(value) : validUtr(value)))) return;
      saving = true;
      try {
        const response = await fetch("/api/checkout-details", {
          method:"POST", headers:{"Content-Type":"application/json"}, keepalive:true,
          body:JSON.stringify({ref:booking,field,value}),
        });
        if (!response.ok) throw new Error();
        last = value;
        if (active) setMessage(value ? "Saved" : "");
      } catch {
        if (active) setMessage("Couldn’t save yet. Submit the form to retry.");
      } finally {
        saving = false;
        if (active && value !== el.value.trim()) void save();
      }
    }
    function schedule() {
      setMessage("");
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 450);
    }
    function onHide() { if (document.hidden) void save(); }
    el.addEventListener("input", schedule);
    el.addEventListener("blur", save);
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      active = false;
      window.clearTimeout(timer);
      el.removeEventListener("input", schedule);
      el.removeEventListener("blur", save);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [booking, field, initial, upi]);
  return <>
    <label htmlFor={id}>{upi ? "Your payer UPI ID" : "12-digit UPI transaction reference (UTR)"}</label>
    <input ref={input} id={id} name={id} type="text" defaultValue={initial ?? ""}
      inputMode={upi ? "text" : "numeric"} placeholder={upi ? "name@bank" : "12-digit UTR"}
      autoComplete="off" autoCapitalize="none" spellCheck={false} required
      pattern={upi ? payerPattern : "[0-9]{12}"} maxLength={upi ? 100 : 12} />
    {message && <small role="status">{message}</small>}
  </>;
}

export default function PaymentDetails({booking,upi,utr,sleigh}: {
  booking:string; upi:string|null; utr:string|null; sleigh:boolean;
}) {
  return <>
    <small>Use the UPI ID you paid from.{sleigh && " We’ll also use it for any refund."} Never enter your PIN. These fields save as you go. Submit below for verification.</small>
    <Detail field="upi" booking={booking} initial={upi} />
    <Detail field="utr" booking={booking} initial={utr} />
  </>;
}
