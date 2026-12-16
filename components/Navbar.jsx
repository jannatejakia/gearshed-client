"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { FaBars, FaMoon, FaSun, FaToolbox, FaXmark } from "react-icons/fa6";
import { authClient } from "@/lib/auth-client";

const links = [
  { href: "/", label: "Home" },
  { href: "/equipment", label: "All Equipment" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "gearsheddark" ? "gearshed" : "gearsheddark";
  root.dataset.theme = theme;
  try {
    localStorage.setItem("gearshed-theme", theme);
  } catch {
    // The theme still applies to the current page.
  }
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function logout() {
    setSigningOut(true);
    try {
      const { error } = await authClient.signOut();
      if (error) throw new Error(error.message || "Could not log out.");
      setOpen(false);
      toast.success("Logged out.");
      router.replace("/");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not log out.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="border-b border-base-300 bg-base-100">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-2 px-4 sm:px-6"
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            setOpen(false);
            document.getElementById("main-menu-toggle")?.focus();
          }
        }}
      >
        <Link
          href="/"
          className="mr-auto flex items-center gap-2.5 text-xl font-bold tracking-tight"
          onClick={() => setOpen(false)}
        >
          <span className="grid size-9 place-items-center rounded-field bg-primary text-primary-content">
            <FaToolbox aria-hidden="true" />
          </span>
          GearShed
        </Link>

        <button type="button" className="btn btn-ghost btn-square md:order-last" aria-label="Toggle color theme" onClick={toggleTheme}>
          <FaMoon className="theme-moon" aria-hidden="true" />
          <FaSun className="theme-sun" aria-hidden="true" />
        </button>
        <button
          id="main-menu-toggle"
          type="button"
          className="btn btn-ghost btn-square md:hidden"
          aria-controls="main-menu"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <FaXmark aria-hidden="true" /> : <FaBars aria-hidden="true" />}
        </button>

        <div id="main-menu" className={`${open ? "flex" : "hidden"} w-full flex-col gap-3 border-t border-base-300 py-3 md:flex md:w-auto md:flex-row md:items-center md:border-0 md:py-0`}>
          <ul className="menu w-full gap-1 p-0 md:menu-horizontal md:w-auto">
            {links.map(({ href, label }) => {
              const active = pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={active ? "menu-active" : undefined}
                    aria-current={pathname === href ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="flex min-h-9 flex-wrap items-center gap-2">
            {isPending && !session?.user ? (
              <span className="loading loading-spinner loading-sm" role="status" aria-label="Checking session" />
            ) : session?.user ? (
              <>
                <Link href="/dashboard" className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>Dashboard</Link>
                <button type="button" className="btn btn-sm btn-outline" disabled={signingOut} onClick={logout}>
                  {signingOut ? "Logging out…" : "Logout"}
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>Login</Link>
                <Link href="/register" className="btn btn-sm btn-primary" onClick={() => setOpen(false)}>Register</Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
