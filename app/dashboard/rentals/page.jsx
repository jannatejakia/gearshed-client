"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import Loading from "@/app/loading";

const pageSize = 10;
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function RentalsPage() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let current = true;
    api("/bookings/mine", { auth: true }).then((data) => {
      if (!Array.isArray(data)) throw new Error("Invalid rentals response.");
      if (current) setBookings(data);
    }).catch((failure) => { if (current) setError(failure.message || "Couldn’t load rentals."); });
    return () => { current = false; };
  }, [revision]);

  const pages = Math.max(1, Math.ceil((bookings?.length ?? 0) / pageSize));
  const currentPage = Math.min(page, pages);

  return (
    <section>
      <h1 className="mb-5 text-3xl font-bold tracking-tight">My Rentals</h1>
      {error ? <div><p role="alert">{error}</p><button className="btn btn-outline mt-3" onClick={() => { setError(""); setRevision(revision + 1); }}>Try again</button></div>
        : !bookings ? <Loading />
        : !bookings.length ? <p>You haven’t booked any equipment yet.</p>
        : <>
          <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
            <table className="table table-zebra">
              <caption className="sr-only">Your equipment bookings</caption>
              <thead><tr><th>Equipment</th><th>Owner</th><th>Dates</th><th>Quantity</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
              <tbody>
                {bookings.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((booking) => (
                  <tr key={booking._id}>
                    <th>{booking.equipmentName}<span className="block text-xs font-normal text-base-content/70">{booking._id}</span></th>
                    <td>{booking.owner?.name ?? "—"}</td>
                    <td className="whitespace-nowrap">{booking.startDate?.slice(0, 10)} – {booking.endDate?.slice(0, 10)}</td>
                    <td>{booking.quantity}</td><td>{booking.amount == null ? "—" : usd.format(booking.amount)}</td>
                    <td className="capitalize">{booking.paymentStatus ?? "—"}</td>
                    <td><span className="badge badge-outline capitalize">{booking.status ?? "Unknown"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && <nav aria-label="Rental pages" className="mt-4 flex flex-wrap items-center gap-3">
            <button className="btn btn-outline" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span role="status">Page {currentPage} of {pages}</span>
            <button className="btn btn-outline" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Next</button>
          </nav>}
        </>}
    </section>
  );
}
