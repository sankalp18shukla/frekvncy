"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, null as { error?: string } | null);
  return (
    <div className="adm-login">
      <div className="login-art"><img src="/brand/logo-word.png" alt="FREKVNCY" /></div>
      <form action={action}>
        <span className="rail-label">FREKVNCY / Admin</span>
        <h1>Team sign in</h1>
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
