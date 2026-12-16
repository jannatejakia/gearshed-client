"use client";

import Link from "next/link";
import { FaArrowRight, FaImage, FaLocationDot } from "react-icons/fa6";
import { formatUsd, isEquipmentAvailable, RENTAL_TYPES } from "@/lib/constants";

export function EquipmentImage({ src, name, className = "" }) {
  return (
    <div className={`relative overflow-hidden bg-base-300 ${className}`}>
      <div className="absolute inset-0 grid place-items-center text-base-content/40" aria-hidden="true">
        <FaImage className="size-8" />
      </div>
      {src && (
        <img
          src={src}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
          onError={(event) => { event.currentTarget.hidden = true; }}
        />
      )}
    </div>
  );
}

export function AvailabilityBadge({ item }) {
  const available = isEquipmentAvailable(item);
  return (
    <span className={`badge ${available ? "badge-success" : "badge-neutral"}`}>
      {available ? "Available" : "Unavailable"}
    </span>
  );
}

export function EquipmentCardSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-box border border-base-300 bg-base-100">
      <div className="skeleton aspect-[16/10] w-full rounded-none" />
      <div className="space-y-4 p-5">
        <div className="skeleton h-3 w-2/5" />
        <div className="skeleton h-6 w-4/5" />
        <div className="skeleton h-4 w-3/5" />
        <div className="skeleton h-10 w-full" />
      </div>
    </div>
  );
}

export default function EquipmentCard({ item }) {
  const rental = RENTAL_TYPES[item.rentalType];
  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
      <div className="relative">
        <EquipmentImage src={item.image} name={item.name} className="aspect-[16/10]" />
        <div className="absolute top-3 right-3"><AvailabilityBadge item={item} /></div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-sm font-medium text-primary">{item.category}</p>
        <h3 className="break-words text-xl font-bold leading-tight">{item.name}</h3>
        <p className="flex items-start gap-2 text-sm text-base-content/75">
          <FaLocationDot aria-hidden="true" className="mt-0.5 shrink-0" />
          <span className="break-words">{item.location}</span>
        </p>
        <div className="mt-auto pt-3">
          <p className="text-xl font-bold">
            {formatUsd(item.price)}
            {rental && <span className="ml-1 text-sm font-normal text-base-content/75">/ {rental.unit}</span>}
          </p>
          <Link
            href={`/equipment/${encodeURIComponent(item._id)}`}
            className="btn btn-outline mt-4 w-full"
            aria-label={`View details for ${item.name}`}
          >
            View Details <FaArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
