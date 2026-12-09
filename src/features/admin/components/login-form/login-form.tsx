"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";
import { startTransition, useActionState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { login, type ActionState } from "../../actions";
import { Field, inputClass } from "../fields";

/** Email + password only: accounts are created by an administrator, and the backend cannot send email yet. */
export function LoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(login, {});

  // Submit without React's automatic form reset, so a wrong password does not also clear the email
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
      <Field label="Email" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          className={`${inputClass} h-10`}
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={`${inputClass} h-10`}
        />
      </Field>
      {state.error && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-danger">
          <WarningCircleIcon size={18} aria-hidden className="mt-px shrink-0" />
          {state.error}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={pending} className="mt-1 h-10 w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
