"use client";

import { useEffect, useState } from "react";
import Loading from "@/app/loading";
import { api } from "@/lib/api";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function EquipmentRentalsPage() {
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    api("/bookings/owner", { auth: true }).then((bookings) => {
      if (!Array.isArray(bookings)) throw new Error("Invalid rentals response.");
      if (current) setResult({ bookings });
    }).catch((error) => { if (current) setResult({ error: error.message || "Couldn’t load equipment rentals." }); });
    return () => { current = false; };
  }, [revision]);

  return (
    <section>
      <h1 className="mb-5 text-3xl font-bold tracking-tight">Equipment Rentals</h1>
      {!result ? <Loading /> : result.error ? (
        <div><p role="alert">{result.error}</p><button className="btn btn-outline mt-3" onClick={() => { setResult(null); setRevision(revision + 1); }}>Try again</button></div>
      ) : !result.bookings.length ? <p>No rentals have been booked for your equipment.</p> : (
        <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
          <table className="table table-zebra">
            <caption className="sr-only">Bookings for equipment you own</caption>
            <thead><tr><th>Equipment</th><th>Customer</th><th>Dates</th><th>Quantity</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              {result.bookings.map((booking) => (
                <tr key={booking._id}>
                  <th>{booking.equipmentName}<span className="block text-xs font-normal">{booking._id}</span></th>
                  <td>{booking.customer?.name ?? "—"}<span className="block text-xs">{booking.customer?.email}</span></td>
                  <td className="whitespace-nowrap">{booking.startDate?.slice(0, 10)} – {booking.endDate?.slice(0, 10)}</td>
                  <td>{booking.quantity}</td><td>{booking.amount == null ? "—" : usd.format(booking.amount)}</td>
                  <td className="capitalize">{booking.paymentStatus ?? "—"}</td>
                  <td><span className="badge badge-outline capitalize">{booking.status ?? "Unknown"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
