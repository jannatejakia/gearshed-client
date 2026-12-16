"use client";

import { Suspense } from "react";
import Link from "next/link";
import { FaGoogle } from "react-icons/fa6";
import Loading from "@/app/loading";
import { authClient, googleEnabled, useAuthFlow } from "@/lib/auth-client";

function LoginForm() {
  const { busy, continueWithGoogle, finishingGoogle, googleFailed, nextQuery, submit } = useAuthFlow("/login");

  function onSubmit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void submit(
      () => authClient.signIn.email({
        email: String(fields.get("email")).trim(),
        password: String(fields.get("password")),
      }),
      "Logged in successfully.",
    );
  }

  if (finishingGoogle) return <Loading />;

  return (
    <section className="auth-card" aria-labelledby="login-heading">
      <h1 id="login-heading" className="text-3xl font-bold tracking-tight">Log in</h1>
      <p className="mt-2 text-sm text-base-content/75">
        New to GearShed? <Link className="link link-primary font-semibold" href={`/register${nextQuery}`}>Create an account</Link>
      </p>

      {googleFailed && <p role="alert" className="alert alert-error mt-5 text-sm">Google sign-in couldn’t be completed. Please try again.</p>}
      <form onSubmit={onSubmit} className="mt-6">
        <fieldset disabled={busy} className="grid gap-4">
          <label className="auth-field">
            Email
            <input name="email" type="email" autoComplete="email" required className="input w-full" />
          </label>
          <label className="auth-field">
            Password
            <input name="password" type="password" autoComplete="current-password" required className="input w-full" />
          </label>
          <button type="submit" className="btn btn-primary mt-1 w-full">
            {busy ? "Please wait…" : "Log in"}
          </button>
        </fieldset>
      </form>

      {googleEnabled && (
        <>
          <div className="divider text-sm">or</div>
          <button type="button" onClick={continueWithGoogle} disabled={busy} className="btn btn-outline w-full">
            <FaGoogle aria-hidden="true" />
            Continue with Google
          </button>
        </>
      )}
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Loading />}>
      <LoginForm />
    </Suspense>
  );
}
