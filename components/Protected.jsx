"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

function SessionSpinner({ label = "Checking session" }) {
  return (
    <div className="grid min-h-48 place-items-center" role="status">
      <span className="loading loading-spinner text-primary" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

function SessionGuard({ children, roles }) {
  const { data: session, isPending, error, refetch } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const user = session?.user;

  useEffect(() => {
    if (isPending || user || error || !pathname) return;
    const next = `${pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    router.replace(`/login?${new URLSearchParams({ next })}`);
  }, [error, isPending, pathname, query, router, user]);

  if (isPending) return <SessionSpinner />;

  if (!user && error) {
    if (error.status === 401) {
      const next = `${pathname || "/dashboard"}${query ? `?${query}` : ""}`;
      return (
        <div className="auth-card">
          <a className="btn btn-primary" href={`/login?${new URLSearchParams({ next })}`}>Log in to continue</a>
        </div>
      );
    }

    return (
      <div className="auth-card">
        <p role="alert">We couldn’t check your session.</p>
        <button type="button" className="btn btn-primary mt-4" onClick={() => refetch()}>Try again</button>
      </div>
    );
  }

  if (!user) return <SessionSpinner label="Redirecting to login" />;

  if (roles?.length && !roles.includes(user.role ?? "customer")) {
    return (
      <section className="auth-card">
        <h1 className="text-2xl font-bold">Access forbidden</h1>
        <p className="mt-2">Your account type can’t access this page.</p>
      </section>
    );
  }

  return children;
}

export default function Protected({ children, roles }) {
  return (
    <Suspense fallback={<SessionSpinner />}>
      <SessionGuard roles={roles}>{children}</SessionGuard>
    </Suspense>
  );
}
