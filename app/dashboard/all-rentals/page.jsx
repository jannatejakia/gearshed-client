"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Loading from "@/app/loading";
import { api } from "@/lib/api";

const statuses = ["confirmed", "active", "completed", "cancelled"];
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function AllRentalsPage() {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    api("/admin/rentals", { auth: true }).then((bookings) => {
      if (!Array.isArray(bookings)) throw new Error("Invalid rentals response.");
      if (current) setResult({ bookings });
    }).catch((error) => { if (current) setResult({ error: error.message || "Couldn’t load rentals." }); });
    return () => { current = false; };
  }, [revision]);

  async function updateStatus(id, status) {
    if (busy) return;
    setBusy(id);
    try {
      await api(`/admin/rentals/${encodeURIComponent(id)}`, { auth: true, method: "PATCH", body: { status } });
      setResult((previous) => ({ bookings: previous.bookings.map((booking) => booking._id === id ? { ...booking, status } : booking) }));
      toast.success("Rental status updated.");
    } catch (error) {
      toast.error(error.message || "Couldn’t update the rental.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <h1 className="mb-5 text-3xl font-bold tracking-tight">All Rentals</h1>
      {!result ? <Loading /> : result.error ? (
        <div><p role="alert">{result.error}</p><button className="btn btn-outline mt-3" onClick={() => { setResult(null); setRevision(revision + 1); }}>Try again</button></div>
      ) : !result.bookings.length ? <p>No rentals found.</p> : (
        <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
          <table className="table table-zebra">
            <caption className="sr-only">Manage marketplace rentals</caption>
            <thead><tr><th>Equipment</th><th>Customer</th><th>Owner</th><th>Dates</th><th>Quantity</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              {result.bookings.map((booking) => (
                <tr key={booking._id}>
                  <th>{booking.equipmentName}<span className="block text-xs font-normal">{booking._id}</span></th>
                  <td>{booking.customer?.name ?? "—"}<span className="block text-xs">{booking.customer?.email}</span></td>
                  <td>{booking.owner?.name ?? "—"}<span className="block text-xs">{booking.owner?.email}</span></td>
                  <td className="whitespace-nowrap">{booking.startDate?.slice(0, 10)} – {booking.endDate?.slice(0, 10)}</td>
                  <td>{booking.quantity}</td><td>{booking.amount == null ? "—" : usd.format(booking.amount)}</td>
                  <td className="capitalize">{booking.paymentStatus ?? "—"}</td>
                  <td>
                    <select className="select select-sm min-w-32 capitalize" value={booking.status ?? ""} aria-label={`Status for booking ${booking._id}`} disabled={busy !== null} onChange={(event) => updateStatus(booking._id, event.target.value)}>
                      {!statuses.includes(booking.status) && <option value={booking.status ?? ""} disabled>{booking.status || "Select status"}</option>}
                      {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
