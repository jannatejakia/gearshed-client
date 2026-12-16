"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FaArrowLeft, FaArrowRight, FaMagnifyingGlass } from "react-icons/fa6";
import Loading from "@/app/loading";
import EquipmentCard, { EquipmentCardSkeleton } from "@/components/EquipmentCard";
import { api } from "@/lib/api";
import { CATEGORIES, RENTAL_TYPES } from "@/lib/constants";

const SORTS = [
  ["recent", "Most recent"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
];

function parsePrice(value) {
  if (!value?.trim()) return "";
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? String(number) : "";
}

function readFilters(params) {
  const category = params.get("category");
  const rentalType = params.get("rentalType");
  const availability = params.get("availability");
  const sort = params.get("sort");
  const page = Number(params.get("page"));

  return {
    search: params.get("search")?.trim() || "",
    category: CATEGORIES.includes(category) ? category : "",
    rentalType: Object.hasOwn(RENTAL_TYPES, rentalType) ? rentalType : "",
    min: parsePrice(params.get("min")),
    max: parsePrice(params.get("max")),
    availability: ["available", "unavailable"].includes(availability) ? availability : "",
    sort: SORTS.some(([value]) => value === sort) ? sort : "recent",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

function updateUrl(changes, replace = false) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value === "" || value == null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }

  if (url.href !== window.location.href) {
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }
}

function EquipmentResults({ query, requestedPage }) {
  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState(null);

  useEffect(() => {
    let current = true;
    api(`/equipment?${query}`)
      .then((data) => {
        if (!Array.isArray(data?.items)) throw new Error("Invalid equipment response.");
        if (current) setOutcome({ attempt, data });
      })
      .catch(() => {
        if (current) setOutcome({ attempt, failed: true });
      });
    return () => { current = false; };
  }, [query, attempt]);

  if (outcome?.attempt !== attempt) {
    return (
      <div role="status" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <span className="sr-only">Loading equipment</span>
        {Array.from({ length: 6 }, (_, index) => <EquipmentCardSkeleton key={index} />)}
      </div>
    );
  }

  if (outcome.failed) {
    return (
      <div className="rounded-box border border-base-300 bg-base-100 p-6">
        <p role="alert">Equipment couldn’t be loaded.</p>
        <button type="button" className="btn btn-outline mt-4" onClick={() => setAttempt(attempt + 1)}>Try again</button>
      </div>
    );
  }

  const { items, total, page, pages } = outcome.data;
  const currentPage = Number(page) || requestedPage;
  const lastPage = Number(pages) || 0;

  if (!items.length) {
    return (
      <div className="rounded-box border border-base-300 bg-base-100 p-6" role="status">
        {lastPage > 0 && requestedPage > lastPage ? (
          <>
            <p>This results page is no longer available.</p>
            <button type="button" className="btn btn-outline mt-4" onClick={() => updateUrl({ page: lastPage }, true)}>
              Go to page {lastPage}
            </button>
          </>
        ) : <p>No equipment matches these filters.</p>}
      </div>
    );
  }

  return (
    <>
      <p role="status" className="mb-4 text-sm text-base-content/75">
        {total} {Number(total) === 1 ? "listing" : "listings"}
      </p>
      <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => <EquipmentCard key={item._id} item={item} />)}
      </div>
      {lastPage > 1 && (
        <nav aria-label="Equipment results pages" className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="btn btn-outline"
            disabled={currentPage <= 1}
            onClick={() => updateUrl({ page: currentPage - 1 })}
          >
            <FaArrowLeft aria-hidden="true" /> Previous
          </button>
          <span className="text-sm">Page {currentPage} of {lastPage}</span>
          <button
            type="button"
            className="btn btn-outline"
            disabled={currentPage >= lastPage}
            onClick={() => updateUrl({ page: currentPage + 1 })}
          >
            Next <FaArrowRight aria-hidden="true" />
          </button>
        </nav>
      )}
    </>
  );
}

function EquipmentCatalog() {
  const filters = readFilters(useSearchParams());
  const { search, category, rentalType, min, max, availability, sort, page } = filters;
  const input = useRef(null);
  const timer = useRef(null);
  const [priceError, setPriceError] = useState("");
  const invalidPrice = min !== "" && max !== "" && Number(min) > Number(max);
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();

  useEffect(() => {
    if (timer.current === null && input.current) input.current.value = search;
  }, [search]);

  useEffect(() => {
    function handleBackOrForward() {
      clearTimeout(timer.current);
      timer.current = null;
      if (input.current) input.current.value = new URLSearchParams(window.location.search).get("search") || "";
    }

    window.addEventListener("popstate", handleBackOrForward);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("popstate", handleBackOrForward);
    };
  }, []);

  function changeFilters(changes, replace = false) {
    clearTimeout(timer.current);
    timer.current = null;
    updateUrl({ search: input.current?.value.trim() || "", ...changes, page: null }, replace);
  }

  function applyPrices(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const nextMin = parsePrice(String(fields.get("min") || ""));
    const nextMax = parsePrice(String(fields.get("max") || ""));

    if (nextMin !== "" && nextMax !== "" && Number(nextMin) > Number(nextMax)) {
      setPriceError("Maximum price must be at least the minimum price.");
      return;
    }

    setPriceError("");
    changeFilters({ min: nextMin, max: nextMax });
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14" aria-labelledby="equipment-heading">
      <h1 id="equipment-heading" className="text-4xl font-bold tracking-tight sm:text-5xl">All Equipment</h1>
      <div className="my-7 grid gap-4 rounded-box border border-base-300 bg-base-100 p-4 sm:p-5">
        <form onSubmit={(event) => { event.preventDefault(); changeFilters({}); }} role="search">
          <label className="auth-field">
            Search equipment
            <span className="input flex w-full items-center gap-2">
              <FaMagnifyingGlass aria-hidden="true" />
              <input
                type="search"
                ref={input}
                defaultValue={search}
                placeholder="Search by name, location, or category"
                onChange={() => {
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => changeFilters({}, true), 350);
                }}
              />
            </span>
          </label>
        </form>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="auth-field">
            Category
            <select className="select w-full" value={category} onChange={(event) => changeFilters({ category: event.target.value })}>
              <option value="">All categories</option>
              {CATEGORIES.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="auth-field">
            Rental type
            <select className="select w-full" value={rentalType} onChange={(event) => changeFilters({ rentalType: event.target.value })}>
              <option value="">All rental types</option>
              {Object.entries(RENTAL_TYPES).map(([value, type]) => <option key={value} value={value}>{type.label}</option>)}
            </select>
          </label>
          <label className="auth-field">
            Availability
            <select className="select w-full" value={availability} onChange={(event) => changeFilters({ availability: event.target.value })}>
              <option value="">Any availability</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </label>
          <label className="auth-field">
            Sort by
            <select className="select w-full" value={sort} onChange={(event) => changeFilters({ sort: event.target.value })}>
              {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>

        <form key={`${min}:${max}`} onSubmit={applyPrices} className="flex flex-wrap items-end gap-3">
          <label className="auth-field w-32 grow sm:grow-0">
            Min price (USD)
            <input name="min" type="number" min="0" step="0.01" defaultValue={min} className="input w-full" onInput={() => setPriceError("")} />
          </label>
          <label className="auth-field w-32 grow sm:grow-0">
            Max price (USD)
            <input name="max" type="number" min="0" step="0.01" defaultValue={max} className="input w-full" onInput={() => setPriceError("")} />
          </label>
          <button type="submit" className="btn btn-outline">Apply prices</button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              if (input.current) input.current.value = "";
              setPriceError("");
              changeFilters({ category: "", rentalType: "", min: "", max: "", availability: "", sort: "" });
            }}
          >
            Clear filters
          </button>
        </form>
        {priceError && <p role="alert" className="text-sm text-error">{priceError}</p>}
      </div>

      {invalidPrice ? (
        <p role="alert">Maximum price must be at least the minimum price. Update the price filters to view results.</p>
      ) : (
        <EquipmentResults key={query} query={query} requestedPage={page} />
      )}
    </section>
  );
}

export default function EquipmentPage() {
  return (
    <Suspense fallback={<Loading />}>
      <EquipmentCatalog />
    </Suspense>
  );
}
