"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Loading from "@/app/loading";
import EquipmentCard from "@/components/EquipmentCard";
import { api } from "@/lib/api";

function favoriteItem(entry) {
  const item = entry?.equipment ?? entry?.equipmentId ?? entry;
  if (typeof item === "string") return { _id: item };
  return item?._id ? item : null;
}

export default function FavoritesPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    api("/favorites", { auth: true }).then((data) => {
      if (!Array.isArray(data)) throw new Error("Invalid favorites response.");
      const entries = data.map(favoriteItem);
      if (entries.some((item) => !item)) throw new Error("A favorite is missing its equipment reference.");
      if (current) setItems([...new Map(entries.map((item) => [item._id, item])).values()]);
    }).catch((failure) => { if (current) setError(failure.message || "Couldn’t load favorites."); });
    return () => { current = false; };
  }, [revision]);

  async function remove(item) {
    if (removing || !window.confirm(`Remove ${item.name || "this equipment"} from favorites?`)) return;
    setRemoving(item._id);
    try {
      await api(`/favorites/${encodeURIComponent(item._id)}`, { auth: true, method: "DELETE" });
      setItems((previous) => previous.filter(({ _id }) => _id !== item._id));
      toast.success("Removed from favorites.");
    } catch (failure) {
      toast.error(failure.message || "Couldn’t remove this favorite.");
    } finally {
      setRemoving(null);
    }
  }

  return (
    <section>
      <h1 className="mb-5 text-3xl font-bold tracking-tight">Favorites</h1>
      {error ? <div><p role="alert">{error}</p><button className="btn btn-outline mt-3" onClick={() => { setError(""); setRevision(revision + 1); }}>Try again</button></div>
        : !items ? <Loading />
        : !items.length ? <div><p>No saved equipment yet.</p><Link className="btn btn-primary mt-4" href="/equipment">Browse equipment</Link></div>
        : <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <div key={item._id} className="flex min-w-0 flex-col gap-2">
              <div className="flex-1">
                {item.name && item.price != null ? <EquipmentCard item={item} /> : (
                  <div className="rounded-box border border-base-300 bg-base-100 p-4">
                    <Link className="link link-primary" href={`/equipment/${encodeURIComponent(item._id)}`}>{item.name || "View saved equipment"}</Link>
                  </div>
                )}
              </div>
              <button className="btn btn-outline btn-error" disabled={removing !== null} onClick={() => remove(item)}>
                {removing === item._id ? "Removing…" : "Remove favorite"}
              </button>
            </div>
          ))}
        </div>}
    </section>
  );
}
