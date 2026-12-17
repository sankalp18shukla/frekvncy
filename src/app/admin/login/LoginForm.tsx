"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, null as { error?: string } | null);
  return (
    <div className="adm-login">
      <form action={action}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-word.png" alt="FREKVNCY" />
        <b>Team sign in</b>
        <label htmlFor="pw" style={{ fontSize: 14 }}>
          Admin password
        </label>
        <input id="pw" name="password" type="password" autoComplete="current-password" required autoFocus />
        {state?.error && <p className="err">{state.error}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
