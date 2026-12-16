"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Loading from "@/app/loading";
import { api, uploadImage } from "@/lib/api";
import * as constants from "@/lib/constants";

const defaultCategories = [
  "Construction Equipment", "Photography Equipment", "Vehicles & Transportation",
  "Agriculture Equipment", "Electronics", "Event Equipment",
];
const categories = Object.values(constants).find((value) =>
  Array.isArray(value) && defaultCategories.every((category) => value.includes(category)),
) ?? defaultCategories;

const rentalTypes = ["daily", "weekly", "monthly"];
const rentalConfig = Object.values(constants).find((value) =>
  value && typeof value === "object" && rentalTypes.every((type) => Object.hasOwn(value, type)),
);
const statuses = ["pending", "approved", "rejected"];
const textFields = ["name", "description", "category", "location", "rentalType", "condition", "brand", "model", "terms"];
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const uploadsEnabled = Boolean(process.env.NEXT_PUBLIC_IMGBB_KEY);

export default function EquipmentForm({
  initial = {}, onSubmit, onSuccess, onCancel, onBusyChange, submitLabel = "Save equipment", successMessage = "Equipment updated.",
}) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const fields = new FormData(event.currentTarget);
    const body = Object.fromEntries(textFields.map((field) => [field, String(fields.get(field) ?? "").trim()]));
    const price = String(fields.get("price") ?? "").trim();
    const quantity = String(fields.get("quantity") ?? "").trim();
    const file = fields.get("imageFile");
    const image = String(fields.get("image") ?? "").trim();
    body.price = Number(price);
    body.quantity = Number(quantity);

    if (textFields.some((field) => !body[field]) || !categories.includes(body.category) || !rentalTypes.includes(body.rentalType)) {
      toast.error("Complete all equipment fields and select a valid category and rental type.");
      return;
    }
    if (!price || !Number.isFinite(body.price) || body.price < 0 || !quantity || !Number.isSafeInteger(body.quantity) || body.quantity < 0) {
      toast.error("Enter a valid price and a whole-number quantity.");
      return;
    }

    const hasFile = file instanceof File && file.size > 0;
    const url = image ? URL.parse(image) : null;
    if (!hasFile && (!url || !["https:", "http:"].includes(url.protocol) || url.username || url.password)) {
      toast.error("Upload an image or enter a valid HTTP or HTTPS image URL.");
      return;
    }

    pending.current = true;
    setBusy(true);
    onBusyChange?.(true);
    let saved;
    try {
      body.image = hasFile ? await uploadImage(file) : url.href;
      await onSubmit(body);
      toast.success(successMessage);
      saved = true;
    } catch (error) {
      toast.error(error.message || "Couldn’t save this equipment.");
    } finally {
      pending.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
    if (saved) onSuccess?.();
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
        {[
          ["name", "Equipment name"], ["location", "Location"], ["condition", "Condition"],
          ["brand", "Brand"], ["model", "Model"],
        ].map(([field, label]) => (
          <label className="auth-field" key={field}>{label}<input name={field} required defaultValue={initial[field] ?? ""} className="input w-full" /></label>
        ))}
        <label className="auth-field">
          Category
          <select name="category" required defaultValue={initial.category ?? ""} className="select w-full">
            <option value="" disabled>Select category</option>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className="auth-field">
          Rental type
          <select name="rentalType" required defaultValue={initial.rentalType ?? ""} className="select w-full capitalize">
            <option value="" disabled>Select rental type</option>
            {rentalTypes.map((type) => <option key={type} value={type}>{rentalConfig?.[type]?.label ?? type}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="auth-field">Price (USD)<input name="price" type="number" min="0" step="0.01" required defaultValue={initial.price ?? ""} className="input w-full" /></label>
          <label className="auth-field">Quantity<input name="quantity" type="number" min="0" step="1" required defaultValue={initial.quantity ?? ""} className="input w-full" /></label>
        </div>
        <label className="auth-field">
          {uploadsEnabled ? "Image URL (alternative to upload)" : "Image URL"}
          <input name="image" type="text" inputMode="url" required={!uploadsEnabled} defaultValue={initial.image ?? ""} className="input w-full" />
        </label>
        {uploadsEnabled && <label className="auth-field">
          Upload image
          <input name="imageFile" type="file" accept="image/*" className="file-input w-full" />
          <span className="text-xs font-normal text-base-content/75">A selected file takes precedence over the URL.</span>
        </label>}
        {[
          ["description", "Description"], ["terms", "Rental terms"],
        ].map(([field, label]) => (
          <label className="auth-field sm:col-span-2" key={field}>{label}<textarea name={field} rows={3} required defaultValue={initial[field] ?? ""} className="textarea w-full" /></label>
        ))}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" className="btn btn-primary">{busy ? "Saving…" : submitLabel}</button>
          {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
        </div>
      </fieldset>
    </form>
  );
}

function EquipmentEditor({ item, onClose, onSaved }) {
  const dialog = useRef(null);
  const saving = useRef(false);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="modal" aria-labelledby="equipment-edit-title" onCancel={(event) => {
      event.preventDefault();
      if (!saving.current) onClose();
    }}>
      <div className="modal-box max-w-3xl">
        <h2 id="equipment-edit-title" className="mb-5 break-words text-2xl font-bold">Edit {item.name}</h2>
        <EquipmentForm
          initial={item}
          onCancel={onClose}
          onBusyChange={(busy) => { saving.current = busy; }}
          onSubmit={(body) => api(`/equipment/${encodeURIComponent(item._id)}`, { auth: true, method: "PUT", body })}
          onSuccess={onSaved}
        />
      </div>
    </dialog>
  );
}

export function EquipmentManager({ admin = false }) {
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(null);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    let current = true;
    api(admin ? "/admin/equipment" : "/equipment/mine", { auth: true }).then((items) => {
      if (!Array.isArray(items)) throw new Error("Invalid equipment response.");
      if (current) setResult({ items });
    }).catch((error) => { if (current) setResult({ error: error.message || "Couldn’t load equipment." }); });
    return () => { current = false; };
  }, [admin, revision]);

  function reload() {
    setResult(null);
    setRevision((value) => value + 1);
  }

  async function remove(item) {
    if (busy || !window.confirm(`Delete "${item.name}"? This action cannot be undone.`)) return;
    setBusy(item._id);
    try {
      await api(`/equipment/${encodeURIComponent(item._id)}`, { auth: true, method: "DELETE" });
      setResult((previous) => ({ items: previous.items.filter(({ _id }) => _id !== item._id) }));
      toast.success("Equipment deleted.");
    } catch (error) {
      toast.error(error.message || "Couldn’t delete this equipment.");
    } finally {
      setBusy(null);
    }
  }

  async function updateStatus(item, status) {
    if (!admin || busy) return;
    setBusy(item._id);
    try {
      await api(`/admin/equipment/${encodeURIComponent(item._id)}`, { auth: true, method: "PATCH", body: { status } });
      setResult((previous) => ({ items: previous.items.map((entry) => entry._id === item._id ? { ...entry, status } : entry) }));
      toast.success("Equipment status updated.");
    } catch (error) {
      toast.error(error.message || "Couldn’t update equipment status.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{admin ? "All Equipment" : "My Equipment"}</h1>
        {!admin && <Link href="/dashboard/add-equipment" className="btn btn-primary">Add equipment</Link>}
      </div>
      {!result ? <Loading /> : result.error ? (
        <div><p role="alert">{result.error}</p><button className="btn btn-outline mt-3" onClick={reload}>Try again</button></div>
      ) : !result.items.length ? <p>No equipment listings found.</p> : (
        <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
          <table className="table table-zebra">
            <caption className="sr-only">{admin ? "Marketplace equipment listings" : "Your equipment listings"}</caption>
            <thead><tr><th>Equipment</th><th>Category</th>{admin && <th>Owner</th>}<th>Price</th><th>Quantity</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {result.items.map((item) => (
                <tr key={item._id}>
                  <th>{item.name}<span className="block text-xs font-normal text-base-content/70">{item.location}</span></th>
                  <td>{item.category}</td>
                  {admin && <td>{item.owner?.name ?? item.owner?.email ?? "—"}</td>}
                  <td className="whitespace-nowrap">{item.price == null ? "—" : usd.format(item.price)}<span className="block text-xs capitalize">{item.rentalType}</span></td>
                  <td>{item.quantity}</td>
                  <td>{admin ? (
                    <select className="select select-sm min-w-28 capitalize" aria-label={`Status for ${item.name}`} disabled={busy !== null} value={item.status ?? ""} onChange={(event) => updateStatus(item, event.target.value)}>
                      {!statuses.includes(item.status) && <option value={item.status ?? ""} disabled>{item.status || "Select status"}</option>}
                      {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  ) : <span className="badge badge-outline capitalize">{item.status ?? "Unknown"}</span>}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link className="btn btn-sm btn-ghost" href={`/equipment/${encodeURIComponent(item._id)}`} aria-label={`View ${item.name}`}>View</Link>
                      <button className="btn btn-sm btn-outline" disabled={busy !== null} onClick={() => setEditing(item)}>Edit</button>
                      <button className="btn btn-sm btn-outline btn-error" disabled={busy !== null} onClick={() => remove(item)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <EquipmentEditor key={editing._id} item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </section>
  );
}
