"use client";

import { useActionState } from "react";
import { unlock } from "./actions";

export default function Pin() {
  const [message, action, pending] = useActionState(unlock, "");
  return <form className="door-pin" action={action}>
    <h1>QR verification</h1>
    <label htmlFor="door-pin">Enter your six-digit door PIN</label>
    <input name="pin" id="door-pin" type="password" inputMode="numeric" autoComplete="off"
      pattern="[0-9]{6}" minLength={6} maxLength={6} required placeholder="••••••" />
    {message && <p role="alert">{message}</p>}
    <button disabled={pending}>{pending ? "Checking…" : "Open guest list"}</button>
  </form>;
}
