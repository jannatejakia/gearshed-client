"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FaCircleCheck } from "react-icons/fa6";
import Loading from "@/app/loading";
import Protected from "@/components/Protected";
import { api } from "@/lib/api";
import { formatUsd } from "@/lib/constants";

function Confirmation({ sessionId }) {
  const request = useRef(null);
  const [outcome, setOutcome] = useState(null);

  useEffect(() => {
    let current = true;
    // Reuse the request during Strict Mode effect replay. Express must make confirm idempotent across reloads.
    request.current ??= api("/bookings/confirm", {
      method: "POST",
      auth: true,
      body: { sessionId },
    });

    request.current
      .then((booking) => {
        if (!booking?._id) throw new Error("No booking confirmation was returned.");
        if (current) setOutcome({ booking });
      })
      .catch((error) => {
        if (current) setOutcome({ error: error.message || "We couldn’t confirm this booking." });
      });

    return () => { current = false; };
  }, [sessionId]);

  if (!outcome) {
    return (
      <section className="auth-card" role="status">
        <span className="loading loading-spinner text-primary" aria-hidden="true" />
        <h1 className="mt-3 text-2xl font-bold">Confirming your booking</h1>
      </section>
    );
  }

  if (outcome.error) {
    return (
      <section className="auth-card">
        <h1 className="text-2xl font-bold">Booking confirmation unavailable</h1>
        <p role="alert" className="mt-3">{outcome.error}</p>
        <Link href="/dashboard/rentals" className="btn btn-primary mt-5">Check My Rentals</Link>
      </section>
    );
  }

  const { booking } = outcome;
  const hasAmount = booking.amount != null && booking.amount !== "" && Number.isFinite(Number(booking.amount));
  return (
    <section className="auth-card">
      <FaCircleCheck className="mb-4 size-8 text-success" aria-hidden="true" />
      <h1 className="text-3xl font-bold tracking-tight">Booking confirmed</h1>
      <dl className="mt-5 grid gap-4">
        <div><dt className="text-sm text-base-content/75">Equipment</dt><dd className="font-semibold">{booking.equipmentName}</dd></div>
        <div><dt className="text-sm text-base-content/75">Booking reference</dt><dd className="break-all font-mono text-sm">{booking._id}</dd></div>
        <div><dt className="text-sm text-base-content/75">Amount</dt><dd className="font-semibold">{hasAmount ? formatUsd(booking.amount) : "Unavailable"}</dd></div>
      </dl>
      <Link href="/dashboard/rentals" className="btn btn-primary mt-6">Go to My Rentals</Link>
    </section>
  );
}

function PaymentReturn() {
  const params = useSearchParams();
  const sessionId = (params.get("session_id") || params.get("sessionId"))?.trim();

  if (!sessionId) {
    return (
      <section className="auth-card">
        <h1 className="text-2xl font-bold">Missing checkout reference</h1>
        <p className="mt-3">Open the confirmation link from checkout or check My Rentals for your booking.</p>
        <Link href="/dashboard/rentals" className="btn btn-primary mt-5">Go to My Rentals</Link>
      </section>
    );
  }

  return <Confirmation key={sessionId} sessionId={sessionId} />;
}

export default function PaymentSuccessPage() {
  return (
    <Protected roles={["customer"]}>
      <Suspense fallback={<Loading />}>
        <PaymentReturn />
      </Suspense>
    </Protected>
  );
}
