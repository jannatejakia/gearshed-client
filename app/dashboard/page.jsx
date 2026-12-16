"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Loading from "@/app/loading";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const metrics = {
  owner: [["Equipment", "totalEquipment"], ["Completed rentals", "completedRentals"], ["Total earnings", "totalEarnings", true]],
  admin: [["Users", "totalUsers"], ["Equipment", "totalEquipment"], ["Bookings", "totalBookings"], ["Pending approvals", "pendingApprovals"], ["Completed rentals", "completedRentals"], ["Total revenue", "totalRevenue", true]],
};

function customerSummary(bookings) {
  const months = new Map();
  const paid = bookings.filter((booking) => String(booking.paymentStatus).toLowerCase() === "paid");
  for (const booking of paid) {
    const month = String(booking.createdAt || "").slice(0, 7);
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(month) && booking.amount != null && Number.isFinite(Number(booking.amount))) {
      months.set(month, (months.get(month) ?? 0) + Number(booking.amount));
    }
  }
  const amountsKnown = paid.every(({ amount }) => amount != null && amount !== "" && Number.isFinite(Number(amount)));
  return {
    stats: [
      ["Bookings", bookings.length],
      ["Active rentals", bookings.filter(({ status }) => status === "active").length],
      ["Completed rentals", bookings.filter(({ status }) => status === "completed").length],
      ["Total paid", amountsKnown ? currency.format(paid.reduce((total, booking) => total + Number(booking.amount), 0)) : "—"],
    ],
    monthly: [...months.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([_id, value]) => ({ _id, value })),
    title: "Paid bookings by booking month",
  };
}

function monthLabel(id) {
  if (id && typeof id === "object" && id.year != null && id.month != null) {
    return `${id.year}-${String(id.month).padStart(2, "0")}`;
  }
  return String(id ?? "Unspecified");
}

export default function DashboardPage() {
  const { data: session } = authClient.useSession();
  const sessionRole = session?.user?.role ?? "customer";
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let current = true;
    async function load() {
      const profile = await api("/profile", { auth: true });
      if (!current) return;
      const role = profile?.role ?? sessionRole;
      if (role === "customer") {
        const bookings = await api("/bookings/mine", { auth: true });
        if (current) setResult(customerSummary(bookings));
        return;
      }
      if (!Object.hasOwn(metrics, role)) throw new Error("Dashboard unavailable for this account type.");
      const report = await api(`/analytics/${role}`, { auth: true });
      const stats = metrics[role].map(([label, field, money]) => [
        label, report[field] == null || report[field] === "" ? "—" : money ? currency.format(report[field]) : report[field],
      ]);
      if (current) setResult({ stats, monthly: report.monthly, title: role === "owner" ? "Monthly earnings" : "Monthly revenue" });
    }
    load().catch((error) => { if (current) setResult({ error: error.message || "Couldn’t load analytics." }); });
    return () => { current = false; };
  }, [revision, sessionRole]);

  if (!result) return <Loading />;
  if (result.error) {
    return <div><p role="alert">{result.error}</p><button className="btn btn-outline mt-4" onClick={() => { setResult(null); setRevision(revision + 1); }}>Try again</button></div>;
  }

  const data = (result.monthly ?? []).filter(({ value }) => value != null && value !== "" && Number.isFinite(Number(value)))
    .map(({ _id, value }) => ({ month: monthLabel(_id), amount: Number(value) }));

  return (
    <section>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Dashboard overview</h1>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {result.stats.map(([label, value]) => (
          <div key={label} className="stat min-w-0 rounded-box border border-base-300 bg-base-100 p-4">
            <dt className="text-sm text-base-content/75">{label}</dt>
            <dd className="mt-1 break-words text-2xl font-bold text-primary">{value}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="monthly-chart-title" className="mt-6 min-w-0 rounded-box border border-base-300 bg-base-100 p-4 sm:p-6">
        <h2 id="monthly-chart-title" className="mb-4 text-xl font-bold">{result.title}</h2>
        {data.length ? (
          <>
            <div className="h-72 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} accessibilityLayer>
                  <CartesianGrid stroke="var(--color-base-300)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: "var(--color-base-content)", fontSize: 11 }} minTickGap={18} />
                  <YAxis width={56} tick={{ fill: "var(--color-base-content)", fontSize: 11 }} tickFormatter={(value) => `$${value}`} />
                  <Tooltip formatter={(value) => [currency.format(value), "Amount"]} contentStyle={{ backgroundColor: "var(--color-base-100)", color: "var(--color-base-content)" }} />
                  <Bar dataKey="amount" fill="var(--color-primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-medium">Monthly amounts</summary>
              <dl className="mt-2 space-y-1">
                {data.map(({ month, amount }, index) => <div key={`${month}-${index}`} className="flex max-w-xs justify-between gap-4"><dt>{month}</dt><dd>{currency.format(amount)}</dd></div>)}
              </dl>
            </details>
          </>
        ) : <p>No monthly totals are available.</p>}
      </section>
    </section>
  );
}
