"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaBars, FaUser, FaXmark } from "react-icons/fa6";
import Loading from "@/app/loading";
import Protected from "@/components/Protected";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

const roles = ["customer", "owner", "admin"];
const navigation = {
  customer: [["rentals", "My Rentals"], ["favorites", "Favorites"]],
  owner: [["add-equipment", "Add Equipment"], ["my-equipment", "My Equipment"], ["equipment-rentals", "Equipment Rentals"]],
  admin: [["users", "Users"], ["all-equipment", "All Equipment"], ["all-rentals", "All Rentals"]],
};

function DashboardShell({ children }) {
  const { data: session } = authClient.useSession();
  const pathname = usePathname();
  const [outcome, setOutcome] = useState(null);
  const [revision, setRevision] = useState(0);
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const close = useRef(null);
  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;
    let current = true;
    api("/profile", { auth: true })
      .then((profile) => {
        if (!profile || typeof profile !== "object" || Array.isArray(profile)) throw new Error();
        if (current) setOutcome({ userId, profile });
      })
      .catch(() => {
        if (current) setOutcome({ userId, error: true });
      });
    return () => { current = false; };
  }, [userId, revision]);

  useEffect(() => {
    const reload = () => setRevision((value) => value + 1);
    window.addEventListener("gearshed:profile-updated", reload);
    return () => window.removeEventListener("gearshed:profile-updated", reload);
  }, []);

  useEffect(() => {
    if (open) close.current?.focus();
  }, [open]);

  function closeDrawer() {
    setOpen(false);
    toggle.current?.focus();
  }

  if (!outcome || outcome.userId !== userId) return <Loading />;
  if (outcome.error) {
    return (
      <div className="p-6">
        <p role="alert">Couldn’t load your dashboard profile.</p>
        <button type="button" className="btn btn-primary mt-3" onClick={() => {
          setOutcome(null);
          setRevision(revision + 1);
        }}>Try again</button>
      </div>
    );
  }

  const { profile } = outcome;
  const role = profile.role ?? session?.user?.role ?? "customer";
  const roleLinks = Object.hasOwn(navigation, role) ? navigation[role] : [];
  const segment = pathname?.split("/")[2] ?? "";
  const allowed = roles.includes(role) &&
    (segment === "" || segment === "profile" || roleLinks.some(([path]) => path === segment));

  return (
    <div className="drawer lg:drawer-open w-full min-h-[70dvh]" onKeyDown={(event) => {
      if (event.key === "Escape" && open) closeDrawer();
    }}>
      <input id="dashboard-drawer" type="checkbox" className="drawer-toggle" checked={open} readOnly tabIndex={-1} aria-hidden="true" />
      <div className="drawer-content min-w-0">
        <div className="flex items-center gap-3 border-b border-base-300 bg-base-100 p-3 lg:hidden">
          <button ref={toggle} type="button" className="btn btn-ghost btn-square" aria-label="Open dashboard menu" aria-controls="dashboard-navigation" aria-expanded={open} onClick={() => setOpen(true)}>
            <FaBars aria-hidden="true" />
          </button>
          <span className="font-semibold">Dashboard</span>
        </div>
        <div className="w-full min-w-0 p-4 sm:p-6 lg:p-8">
          {allowed ? children : (
            <section role="alert">
              <h1 className="text-2xl font-bold">Access forbidden</h1>
              <p className="mt-2">Your account type can’t access this dashboard page.</p>
              <Link href="/dashboard" className="btn btn-outline mt-4">Dashboard overview</Link>
            </section>
          )}
        </div>
      </div>
      <aside className="drawer-side z-40 lg:z-auto">
        <button type="button" className="drawer-overlay lg:hidden" aria-label="Close dashboard menu" tabIndex={-1} onClick={closeDrawer} />
        <div className="min-h-full w-[min(17rem,85vw)] border-r border-base-300 bg-base-100 p-4">
          <button ref={close} type="button" className="btn btn-ghost btn-square mb-2 lg:hidden" aria-label="Close dashboard menu" onClick={closeDrawer}>
            <FaXmark aria-hidden="true" />
          </button>
          <Link href="/dashboard/profile" className="mb-4 flex items-center gap-3 rounded-box bg-base-200 p-3" onClick={() => setOpen(false)}>
            <div className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-base-300">
              <FaUser aria-hidden="true" />
              {profile.image && <img src={profile.image} alt="" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" onError={(event) => { event.currentTarget.hidden = true; }} />}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{profile.name || session?.user?.name}</p>
              <p className="truncate text-xs">{profile.email || session?.user?.email}</p>
              <p className="text-xs capitalize text-primary">{role}</p>
            </div>
          </Link>
          <nav id="dashboard-navigation" aria-label="Dashboard navigation">
            <ul className="menu w-full gap-1 p-0">
              {[["", "Overview"], ...roleLinks, ["profile", "Profile"]].map(([path, label]) => {
                const href = path ? `/dashboard/${path}` : "/dashboard";
                const active = pathname === href;
                return (
                  <li key={href}>
                    <Link href={href} className={active ? "menu-active" : undefined} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </aside>
    </div>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <Protected roles={roles}>
      <Suspense fallback={<Loading />}>
        <DashboardShell>{children}</DashboardShell>
      </Suspense>
    </Protected>
  );
}
