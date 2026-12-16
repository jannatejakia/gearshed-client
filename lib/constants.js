export const CATEGORIES = Object.freeze([
  "Construction Equipment",
  "Photography Equipment",
  "Vehicles & Transportation",
  "Agriculture Equipment",
  "Electronics",
  "Event Equipment",
]);

export const RENTAL_TYPES = Object.freeze({
  daily: { label: "Daily", unit: "day", days: 1 },
  weekly: { label: "Weekly", unit: "week", days: 7 },
  monthly: { label: "Monthly", unit: "month", days: 30 },
});

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatUsd(value) {
  return usd.format(value);
}

export function isEquipmentAvailable(item) {
  return String(item.status).trim().toLowerCase() === "available" && Number(item.quantity) > 0;
}
