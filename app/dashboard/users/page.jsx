"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Loading from "@/app/loading";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

const roles = ["customer", "owner", "admin"];

export default function UsersPage() {
  const { data: session } = authClient.useSession();
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    let current = true;
    api("/admin/users", { auth: true }).then((users) => {
      if (!Array.isArray(users)) throw new Error("Invalid users response.");
      if (current) setResult({ users });
    }).catch((error) => { if (current) setResult({ error: error.message || "Couldn’t load users." }); });
    return () => { current = false; };
  }, [revision]);

  async function update(user, body) {
    if (busy) return;
    setBusy(user._id);
    try {
      await api(`/admin/users/${encodeURIComponent(user._id)}`, { auth: true, method: "PATCH", body });
      setResult((previous) => ({ users: previous.users.map((entry) => entry._id === user._id ? { ...entry, ...body } : entry) }));
      if (user._id === session?.user?.id || user.email === session?.user?.email) {
        window.dispatchEvent(new Event("gearshed:profile-updated"));
      }
      toast.success("User updated.");
    } catch (error) {
      toast.error(error.message || "Couldn’t update this user.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <h1 className="mb-5 text-3xl font-bold tracking-tight">Users</h1>
      {!result ? <Loading /> : result.error ? (
        <div><p role="alert">{result.error}</p><button className="btn btn-outline mt-3" onClick={() => { setResult(null); setRevision(revision + 1); }}>Try again</button></div>
      ) : !result.users.length ? <p>No users found.</p> : (
        <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
          <table className="table table-zebra">
            <caption className="sr-only">Manage marketplace users</caption>
            <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {result.users.map((user) => (
                <tr key={user._id}>
                  <th>{user.name}</th><td>{user.email}</td><td>{user.createdAt?.slice(0, 10) ?? "—"}</td>
                  <td>
                    <select className="select select-sm min-w-28 capitalize" aria-label={`Role for ${user.email}`} value={user.role ?? ""} disabled={busy !== null} onChange={(event) => update(user, { role: event.target.value })}>
                      {!roles.includes(user.role) && <option value={user.role ?? ""} disabled>{user.role || "Select role"}</option>}
                      {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                    </select>
                  </td>
                  <td><span className={`badge ${user.blocked ? "badge-error" : "badge-success"}`}>{user.blocked ? "Blocked" : "Enabled"}</span></td>
                  <td><button className={`btn btn-sm btn-outline ${user.blocked ? "" : "btn-error"}`} disabled={busy !== null} onClick={() => update(user, { blocked: !user.blocked })}>{user.blocked ? "Unblock" : "Block"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
