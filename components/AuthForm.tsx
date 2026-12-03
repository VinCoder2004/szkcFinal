"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginAction, registerAction, type AuthState } from "@/app/auth/actions";

function Submit({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button button-primary button-full" disabled={pending}>
      {pending ? busy : label}
    </button>
  );
}

export default function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const [state, action] = useActionState<AuthState, FormData>(mode === "login" ? loginAction : registerAction, {});
  const v = state.values;
  const other = `${mode === "login" ? "/register" : "/login"}?next=${encodeURIComponent(next)}`;

  return (
    <form action={action} className="checkout-form">
      <input type="hidden" name="next" value={next} />
      {mode === "register" && (
        <label className="form-field">Full name
          <input name="name" defaultValue={v?.name} required minLength={2} maxLength={80} autoComplete="name" />
        </label>
      )}
      <label className="form-field">Email
        <input name="email" type="email" defaultValue={v?.email} required maxLength={120} autoComplete="email" />
      </label>
      <label className="form-field">Password
        <input name="password" type="password" required minLength={mode === "register" ? 8 : 1} maxLength={72}
               autoComplete={mode === "login" ? "current-password" : "new-password"} />
      </label>
      {mode === "register" && (
        <label className="form-field">Confirm password
          <input name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
        </label>
      )}
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.notice && <p className="form-notice" role="status">{state.notice}</p>}
      <Submit label={mode === "login" ? "Log in" : "Create account"} busy={mode === "login" ? "Logging in…" : "Creating account…"} />
      <p className="muted small">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <Link href={other} className="auth-switch">{mode === "login" ? "Create an account" : "Log in"}</Link>
      </p>
    </form>
  );
}
