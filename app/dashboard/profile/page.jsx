"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Loading from "@/app/loading";
import { api } from "@/lib/api";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    api("/profile", { auth: true }).then((data) => {
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid profile response.");
      if (current) setProfile(data);
    }).catch((failure) => { if (current) setError(failure.message || "Couldn’t load your profile."); });
    return () => { current = false; };
  }, [revision]);

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const body = Object.fromEntries(["name", "image", "phone", "address"].map((field) => [field, String(fields.get(field) ?? "").trim()]));
    if (!body.name) { toast.error("Enter your name."); return; }
    const photo = body.image ? URL.parse(body.image) : null;
    if (body.image && (!photo || !["https:", "http:"].includes(photo.protocol) || photo.username || photo.password)) {
      toast.error("Enter a valid HTTP or HTTPS photo URL.");
      return;
    }

    setBusy(true);
    try {
      await api("/profile", { auth: true, method: "PATCH", body });
      setProfile((previous) => ({ ...previous, ...body }));
      window.dispatchEvent(new Event("gearshed:profile-updated"));
      toast.success("Profile updated.");
    } catch (failure) {
      toast.error(failure.message || "Couldn’t update your profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1 className="mb-5 text-3xl font-bold tracking-tight">Profile</h1>
      {error ? <div><p role="alert">{error}</p><button className="btn btn-outline mt-3" onClick={() => { setError(""); setRevision(revision + 1); }}>Try again</button></div>
        : !profile ? <Loading />
        : <form onSubmit={save} className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
            <label className="auth-field">Name<input name="name" autoComplete="name" defaultValue={profile.name ?? ""} required className="input w-full" /></label>
            <label className="auth-field">Email<input type="email" value={profile.email ?? ""} readOnly className="input w-full" /></label>
            <label className="auth-field">Photo URL<input name="image" type="url" autoComplete="url" defaultValue={profile.image ?? ""} className="input w-full" /></label>
            <label className="auth-field">Phone<input name="phone" type="tel" autoComplete="tel" defaultValue={profile.phone ?? ""} className="input w-full" /></label>
            <label className="auth-field sm:col-span-2">Address<textarea name="address" autoComplete="street-address" rows={3} defaultValue={profile.address ?? ""} className="textarea w-full" /></label>
            <div className="sm:col-span-2"><button className="btn btn-primary">{busy ? "Saving…" : "Save profile"}</button></div>
          </fieldset>
        </form>}
    </section>
  );
}
