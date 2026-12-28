"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react";
import { signInAction } from "@/app/admin/actions";
import {
  EMPTY_ADMIN_ACTION_STATE,
  type AdminActionState,
} from "@/lib/admin-action-types";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    signInAction,
    EMPTY_ADMIN_ACTION_STATE,
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="admin-login-form">
      {state?.message ? (
        <div className="admin-alert admin-alert-error" role="alert">
          {state.message}
        </div>
      ) : null}

      <div className="admin-field">
        <label htmlFor="admin-email" className="admin-label">
          Email address
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          className="admin-input"
          placeholder="you@example.com"
          defaultValue={state?.values?.email ?? ""}
          autoComplete="username"
          inputMode="email"
          required
          disabled={pending}
        />
      </div>

      <div className="admin-field">
        <label htmlFor="admin-password" className="admin-label">
          Password
        </label>
        <div className="admin-password-wrap">
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            className="admin-input"
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            disabled={pending}
          />
          <button
            type="button"
            className="admin-password-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        className="admin-btn admin-btn-primary admin-btn-block admin-btn-lg"
        disabled={pending}
      >
        {pending ? (
          <>
            <LoaderCircle size={17} className="spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          <>
            <LogIn size={17} aria-hidden="true" />
            Sign In
          </>
        )}
      </button>

      <p className="admin-login-hint">
        Admin access is restricted to authorised farm staff. Customers never need an account to
        place an order.
      </p>
    </form>
  );
}
