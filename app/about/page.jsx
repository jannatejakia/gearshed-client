import Link from "next/link";
import { FaArrowRight } from "react-icons/fa6";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="about-heading">
      <h1 id="about-heading" className="text-4xl font-bold tracking-tight sm:text-5xl">About GearShed</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-base-content/75">
        GearShed connects people who need equipment for a job with owners who have equipment to rent.
        Explore everything from construction machinery to cameras and event gear.
      </p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <article className="flex flex-col items-start rounded-box border border-base-300 bg-base-100 p-6">
          <h2 className="text-2xl font-bold tracking-tight">For renters</h2>
          <p className="mt-3 mb-5 grow text-base-content/75">
            Compare rates, check equipment condition and rental terms, and book the dates you need.
          </p>
          <Link href="/equipment" className="btn btn-primary">Browse equipment <FaArrowRight aria-hidden="true" /></Link>
        </article>
        <article className="flex flex-col items-start rounded-box border border-base-300 bg-base-100 p-6">
          <h2 className="text-2xl font-bold tracking-tight">For owners</h2>
          <p className="mt-3 mb-5 grow text-base-content/75">
            Describe what you have, set a rental rate, and share the terms customers should know before booking.
          </p>
          <Link href="/register" className="btn btn-outline">Create an owner account</Link>
        </article>
      </div>
    </section>
  );
}
