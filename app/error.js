"use client";

import Link from "next/link";

export default function ErrorPage({ error, reset, retry, unstable_retry }) {
  const recover = retry ?? unstable_retry ?? reset;

  return (
    <section className="auth-card">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2">We couldn’t load this page. Please try again.</p>
      {error.digest && <p className="mt-2 break-all text-sm text-base-content/75">Error reference {error.digest}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => recover()}>Try again</button>
        <Link href="/" className="btn btn-ghost">Back to home</Link>
      </div>
    </section>
  );
}
