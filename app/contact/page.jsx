import Link from "next/link";
import { FaEnvelope } from "react-icons/fa6";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const supportEmail = email && /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) ? email : null;

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="contact-heading">
      <h1 id="contact-heading" className="text-4xl font-bold tracking-tight sm:text-5xl">Contact GearShed</h1>
      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <article className="rounded-box border border-base-300 bg-base-100 p-6">
          <h2 className="text-2xl font-bold tracking-tight">Booking questions</h2>
          <p className="mt-3 text-base-content/75">
            Look up your booking reference in My Rentals. For equipment-specific questions, use the owner email on the listing.
          </p>
          <Link href="/dashboard/rentals" className="btn btn-outline mt-5">Open My Rentals</Link>
        </article>
        <article className="rounded-box border border-base-300 bg-base-100 p-6">
          <h2 className="text-2xl font-bold tracking-tight">Marketplace support</h2>
          {supportEmail ? (
            <>
              <p className="mt-3 text-base-content/75">
                Email us about your account or a checkout issue. If your question is about a rental, include your booking reference.
              </p>
              <a href={`mailto:${supportEmail}`} className="btn btn-primary mt-5">
                <FaEnvelope aria-hidden="true" /> Email support
              </a>
            </>
          ) : (
            <p className="mt-3 text-base-content/75">A support email is currently unavailable.</p>
          )}
        </article>
      </div>
    </section>
  );
}
