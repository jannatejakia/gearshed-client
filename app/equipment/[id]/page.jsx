"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import { FaArrowLeft, FaHeart, FaLocationDot, FaUser, FaXmark } from "react-icons/fa6";
import { FaRegHeart } from "react-icons/fa";
import Loading from "@/app/loading";
import { AvailabilityBadge, EquipmentImage } from "@/components/EquipmentCard";
import Protected from "@/components/Protected";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { formatUsd, isEquipmentAvailable, RENTAL_TYPES } from "@/lib/constants";

const DAY_MS = 86_400_000;

function localToday() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
}

function dateMillis(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? date.getTime()
    : NaN;
}

function favoriteEquipmentId(entry) {
  if (typeof entry === "string") return entry;
  const equipment = entry?.equipmentId ?? entry?.equipment ?? entry;
  return typeof equipment === "string" ? equipment : equipment?._id;
}

function FavoriteButton({ id }) {
  const [favorite, setFavorite] = useState(null);
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const saving = useRef(false);

  useEffect(() => {
    let current = true;
    api("/favorites", { auth: true })
      .then((entries) => {
        if (!Array.isArray(entries)) throw new Error("Invalid favorites response.");
        if (current) setFavorite(entries.some((entry) => favoriteEquipmentId(entry) === id));
      })
      .catch(() => {
        if (current) setFavorite(null);
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => { current = false; };
  }, [id, attempt]);

  async function toggleFavorite() {
    if (favorite === null || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      await api(`/favorites/${encodeURIComponent(id)}`, {
        method: favorite ? "DELETE" : "POST",
        auth: true,
      });
      setFavorite(!favorite);
      toast.success(favorite ? "Removed from favorites." : "Added to favorites.");
    } catch (error) {
      toast.error(error.message || "Couldn’t update favorites.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  if (favorite === null) {
    return (
      <button
        type="button"
        className="btn btn-outline"
        disabled={busy}
        onClick={() => { setBusy(true); setAttempt(attempt + 1); }}
      >
        {busy ? "Loading favorites…" : "Retry loading favorites"}
      </button>
    );
  }

  return (
    <button type="button" className="btn btn-outline" disabled={busy} aria-pressed={favorite} onClick={toggleFavorite}>
      {favorite ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
      Favorite
    </button>
  );
}

function BookingDialog({ item }) {
  const dialog = useRef(null);
  const checkout = useRef(false);
  const [today, setToday] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const rental = RENTAL_TYPES[item.rentalType];
  const stock = Number(item.quantity);
  const units = Number(quantity);
  const rate = Number(item.price);
  const days = (dateMillis(endDate) - dateMillis(startDate)) / DAY_MS + 1;
  const periods = rental && days >= 1 ? Math.ceil(days / rental.days) : 0;
  const validQuantity = Number.isSafeInteger(units) && units > 0 && units <= stock;
  const canBook = isEquipmentAvailable(item) && Boolean(rental) &&
    item.price != null && Number.isFinite(rate) && rate >= 0;

  function openDialog() {
    setToday(localToday());
    setError("");
    dialog.current?.showModal();
  }

  async function submitBooking(event) {
    event.preventDefault();
    if (checkout.current || !canBook) return;

    const fields = new FormData(event.currentTarget);
    const phone = String(fields.get("phone") || "").trim();
    const address = String(fields.get("address") || "").trim();
    const notes = String(fields.get("notes") || "").trim();

    if (!periods || startDate < localToday() || !validQuantity || !phone || !address) {
      setError("Choose valid rental dates and a quantity within stock, then enter your phone and address.");
      return;
    }

    checkout.current = true;
    setBusy(true);
    setError("");
    try {
      const { url } = await api("/bookings/checkout", {
        method: "POST",
        auth: true,
        body: { equipmentId: item._id, startDate, endDate, quantity: units, phone, address, notes },
      });

      const destination = typeof url === "string" ? URL.parse(url) : null;
      if (!destination || destination.protocol !== "https:" || destination.username || destination.password) {
        throw new Error("Checkout didn’t return a valid payment URL.");
      }

      window.location.href = destination.href;
    } catch (checkoutError) {
      setError(checkoutError.message || "Couldn’t start checkout. Please try again.");
      checkout.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn btn-primary" disabled={!canBook} onClick={openDialog}>Book Now</button>
      <dialog
        ref={dialog}
        className="modal"
        aria-labelledby="booking-title"
        onCancel={(event) => { if (checkout.current) event.preventDefault(); }}
      >
        <div className="modal-box max-w-lg">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 id="booking-title" className="text-2xl font-bold">Book {item.name}</h2>
            <button type="button" aria-label="Close booking form" className="btn btn-ghost btn-square shrink-0" disabled={busy} onClick={() => dialog.current?.close()}>
              <FaXmark aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={submitBooking}>
            <fieldset className="grid min-w-0 gap-4" disabled={busy}>
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <label className="auth-field">
                  Start date
                  <input
                    type="date"
                    name="startDate"
                    required
                    min={today}
                    value={startDate}
                    onChange={(event) => {
                      const date = event.target.value;
                      setStartDate(date);
                      if (endDate && endDate < date) setEndDate("");
                    }}
                    className="input w-full"
                  />
                </label>
                <label className="auth-field">
                  End date
                  <input type="date" name="endDate" required min={startDate || today} value={endDate} onChange={(event) => setEndDate(event.target.value)} className="input w-full" />
                </label>
              </div>
              <label className="auth-field">
                Quantity
                <input type="number" name="quantity" required min="1" max={stock} step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="input w-full" />
              </label>
              <label className="auth-field">
                Phone
                <input type="tel" name="phone" required autoComplete="tel" className="input w-full" />
              </label>
              <label className="auth-field">
                Address
                <textarea name="address" required autoComplete="street-address" rows={2} className="textarea w-full" />
              </label>
              <label className="auth-field">
                Notes (optional)
                <textarea name="notes" rows={2} className="textarea w-full" />
              </label>
              <div className="rounded-field bg-base-200 p-4" aria-live="polite">
                <p className="flex flex-wrap justify-between gap-2 font-bold">
                  <span>Estimated total</span>
                  <span>{periods && validQuantity && canBook ? formatUsd(rate * periods * units) : "—"}</span>
                </p>
                {periods > 0 && validQuantity && canBook && (
                  <p className="mt-1 text-sm text-base-content/75">
                    {days} {days === 1 ? "day" : "days"} · {periods} {rental.unit}{periods === 1 ? "" : "s"} billed × {units} {units === 1 ? "unit" : "units"}
                  </p>
                )}
              </div>
              {error && <p role="alert" className="text-sm text-error">{error}</p>}
              <button type="submit" className="btn btn-primary w-full">
                {busy ? "Opening checkout…" : "Continue to checkout"}
              </button>
            </fieldset>
          </form>
        </div>
      </dialog>
    </>
  );
}

function EquipmentDetails({ id }) {
  const { data: session } = authClient.useSession();
  const [outcome, setOutcome] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    api(`/equipment/${encodeURIComponent(id)}`, { auth: true })
      .then((item) => {
        if (!item?._id) throw new Error("Equipment listing not found.");
        if (current) setOutcome({ attempt, item });
      })
      .catch((error) => {
        if (current) setOutcome({ attempt, error: error.message || "Couldn’t load this listing." });
      });
    return () => { current = false; };
  }, [id, attempt]);

  if (outcome?.attempt !== attempt) return <Loading />;

  const { item, error } = outcome;
  const rental = item && RENTAL_TYPES[item.rentalType];
  const customer = Boolean(session?.user) && (session.user.role ?? "customer") === "customer";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/equipment" className="link link-hover mb-6 inline-flex items-center gap-2 text-sm font-semibold">
        <FaArrowLeft aria-hidden="true" /> All Equipment
      </Link>

      {error ? (
        <section className="rounded-box border border-base-300 bg-base-100 p-6">
          <h1 className="text-2xl font-bold">Couldn’t open this listing</h1>
          <p role="alert" className="mt-2">{error}</p>
          <button type="button" className="btn btn-outline mt-4" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </section>
      ) : (
        <>
          <section className="grid gap-6 lg:grid-cols-[1.1fr_1fr]" aria-labelledby="item-heading">
            <EquipmentImage src={item.image} name={item.name} className="aspect-[4/3] rounded-box" />
            <div className="min-w-0 rounded-box border border-base-300 bg-base-100 p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm font-semibold text-primary">{item.category}</p>
                <AvailabilityBadge item={item} />
              </div>
              <h1 id="item-heading" className="mt-3 break-words text-4xl font-bold tracking-tight">{item.name}</h1>
              <p className="mt-3 flex items-center gap-2 text-base-content/75">
                <FaLocationDot aria-hidden="true" /> {item.location}
              </p>
              <p className="mt-5 text-3xl font-bold">
                {formatUsd(item.price)}
                {rental && <span className="ml-1 text-base font-normal text-base-content/75">/ {rental.unit}</span>}
              </p>
              <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-base-300 py-5">
                {[
                  ["Rental type", rental?.label ?? item.rentalType],
                  ["Quantity", item.quantity],
                  ["Condition", item.condition],
                  ["Brand", item.brand],
                  ["Model", item.model],
                  ["Listing status", item.status],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-base-content/75">{label}</dt>
                    <dd className="break-words font-semibold capitalize">{value ?? "Unspecified"}</dd>
                  </div>
                ))}
              </dl>
              {customer && (
                <div className="mt-6 flex flex-wrap gap-3">
                  <BookingDialog item={item} />
                  <FavoriteButton id={id} />
                </div>
              )}
            </div>
          </section>

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
            <div className="space-y-6">
              <section className="rounded-box border border-base-300 bg-base-100 p-6">
                <h2 className="text-2xl font-bold tracking-tight">Description</h2>
                <p className="mt-3 leading-relaxed whitespace-pre-wrap break-words">{item.description || "No description provided."}</p>
              </section>
              <section className="rounded-box border border-base-300 bg-base-100 p-6">
                <h2 className="text-2xl font-bold tracking-tight">Rental terms</h2>
                <p className="mt-3 leading-relaxed whitespace-pre-wrap break-words">{item.terms || "No rental terms provided."}</p>
              </section>
            </div>
            <section className="rounded-box border border-base-300 bg-base-100 p-6">
              <h2 className="text-2xl font-bold tracking-tight">Equipment owner</h2>
              <div className="mt-4 flex items-center gap-4">
                <div className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-base-200">
                  <FaUser aria-hidden="true" />
                  {item.owner?.image && (
                    <img src={item.owner.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" onError={(event) => { event.currentTarget.hidden = true; }} />
                  )}
                </div>
                <div className="min-w-0 break-words">
                  <p className="font-semibold">{item.owner?.name || "Name unavailable"}</p>
                  {item.owner?.email && <p className="text-sm text-base-content/75">{item.owner.email}</p>}
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function EquipmentRoute() {
  const { id } = useParams();
  if (typeof id !== "string" || !id) return <Loading />;
  return <EquipmentDetails key={id} id={id} />;
}

export default function EquipmentDetailPage() {
  return (
    <Protected>
      <Suspense fallback={<Loading />}>
        <EquipmentRoute />
      </Suspense>
    </Protected>
  );
}
