import Link from "next/link";
import { FaToolbox, FaXTwitter } from "react-icons/fa6";

export default function Footer() {
  return (
    <footer className="border-t border-base-300 bg-base-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-7 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link href="/" className="flex w-fit items-center gap-2 font-bold">
          <FaToolbox className="text-primary" aria-hidden="true" />
          GearShed
        </Link>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link className="link link-hover" href="/equipment">All Equipment</Link>
          <Link className="link link-hover" href="/about">About</Link>
          <Link className="link link-hover" href="/contact">Contact</Link>
          <a href="https://x.com/intent/post?text=GearShed" className="link link-hover flex items-center gap-1.5">
            <FaXTwitter aria-hidden="true" />
            Share on X
          </a>
        </nav>
        <small className="text-base-content/75">© {new Date().getFullYear()} GearShed</small>
      </div>
    </footer>
  );
}
