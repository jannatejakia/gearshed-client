"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  FaArrowRight, FaCalendarDays, FaCamera, FaCheck, FaHandshake,
  FaLaptop, FaLocationDot, FaStar, FaTent, FaToolbox, FaTractor, FaTruck,
} from "react-icons/fa6";
import EquipmentCard, { EquipmentCardSkeleton } from "@/components/EquipmentCard";
import { api } from "@/lib/api";
import { CATEGORIES } from "@/lib/constants";

const PHOTO = "https://images.unsplash.com/photo-1583024011792-b165975b52f5?auto=format&fit=max&q=82";
const categoryIcons = [FaToolbox, FaCamera, FaTruck, FaTractor, FaLaptop, FaTent];

const benefits = [
  { icon: FaLocationDot, title: "Find equipment by location", text: "Search the catalog by name, location, or category before you make a trip." },
  { icon: FaCalendarDays, title: "Rent for the time you need", text: "Compare daily, weekly, and monthly rates and estimate your total for your dates." },
  { icon: FaHandshake, title: "Know who you’re renting from", text: "See the owner, equipment condition, and rental terms on each listing." },
];

const steps = [
  { title: "Find your equipment", text: "Filter by price, category, and availability to narrow the catalog." },
  { title: "Choose your dates", text: "Enter your rental dates and quantity, then review the estimated total." },
  { title: "Complete checkout", text: "Pay through checkout and open My Rentals to view your confirmed booking." },
];

const exampleReviews = [
  { name: "Maya", role: "Photographer", rating: 5, quote: "I could compare day rates and find a camera kit for a weekend shoot." },
  { name: "Jon", role: "Site supervisor", rating: 5, quote: "The listing showed the model and condition before I reserved the equipment." },
  { name: "Leah", role: "Event planner", rating: 4, quote: "Choosing a quantity saved time when I needed several units for one event." },
  { name: "Ravi", role: "Small farm operator", rating: 5, quote: "Seeing the weekly rate upfront helped me budget for the job." },
];

function Section({ id, title, action, children, className = "" }) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <h2 id={id} className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}

function FeaturedEquipment() {
  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState(null);

  useEffect(() => {
    let current = true;
    api("/equipment/featured")
      .then((items) => {
        if (!Array.isArray(items)) throw new Error("Invalid featured equipment response.");
        if (current) setOutcome({ attempt, items: items.slice(0, 6) });
      })
      .catch(() => {
        if (current) setOutcome({ attempt, failed: true });
      });
    return () => { current = false; };
  }, [attempt]);

  const pending = outcome?.attempt !== attempt;
  if (pending) {
    return (
      <div role="status" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <span className="sr-only">Loading featured equipment</span>
        {Array.from({ length: 6 }, (_, index) => <EquipmentCardSkeleton key={index} />)}
      </div>
    );
  }

  if (outcome.failed) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <p role="alert">Featured equipment couldn’t be loaded.</p>
        <button type="button" className="btn btn-outline" onClick={() => setAttempt(attempt + 1)}>Try again</button>
      </div>
    );
  }

  if (!outcome.items.length) return <p>No equipment is featured right now.</p>;

  return (
    <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {outcome.items.map((item) => <EquipmentCard key={item._id} item={item} />)}
    </div>
  );
}

export default function HomePage() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#102522] text-white">
        {/* Excavator photo by EESOFUFFZICH on Unsplash. */}
        <img
          src={`${PHOTO}&w=1920`}
          srcSet={`${PHOTO}&w=800 800w, ${PHOTO}&w=1280 1280w, ${PHOTO}&w=1920 1920w`}
          sizes="100vw"
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[62%_52%]"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#071816]/95 via-[#071816]/80 to-[#071816]/30" />
        <motion.div
          initial={false}
          animate={reduceMotion ? undefined : { y: [14, 0] }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mx-auto flex min-h-[29rem] max-w-7xl flex-col items-start justify-center px-4 py-20 sm:px-6"
        >
          <h1 className="max-w-xl text-5xl leading-[1.02] font-bold tracking-tight sm:text-7xl">
            Find the right gear for your next job.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-white/90">
            Rent equipment by the day, week, or month from owners on GearShed.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/equipment" className="btn border-[#fbbf24] bg-[#fbbf24] text-[#291b04] hover:bg-[#fcd34d]">
              Browse equipment <FaArrowRight aria-hidden="true" />
            </Link>
            <Link href="/register" className="btn btn-outline border-white/80 text-white hover:bg-white hover:text-[#102522]">
              Create an account
            </Link>
          </div>
        </motion.div>
      </section>

      <Section id="categories" title="Browse by category">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((category, index) => {
            const Icon = categoryIcons[index];
            return (
              <motion.li key={category} whileHover={reduceMotion ? undefined : { y: -4 }} className="h-full">
                <Link
                  href={{ pathname: "/equipment", query: { category } }}
                  className="flex h-full flex-col items-start gap-4 rounded-box border border-base-300 bg-base-100 p-4 font-semibold hover:border-primary"
                >
                  <Icon aria-hidden="true" className="size-6 text-primary" />
                  {category}
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </Section>

      <Section
        id="featured"
        title="Featured equipment"
        className="bg-base-100"
        action={<Link href="/equipment" className="btn btn-outline">View all equipment <FaArrowRight aria-hidden="true" /></Link>}
      >
        <FeaturedEquipment />
      </Section>

      <Section id="benefits" title="Why choose GearShed?">
        <div className="grid gap-6 md:grid-cols-3">
          {benefits.map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-box border border-base-300 bg-base-100 p-6">
              <Icon aria-hidden="true" className="mb-4 size-6 text-primary" />
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="mt-2 text-base-content/75">{text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section id="how-it-works" title="How it works" className="bg-base-100">
        <ol className="grid list-decimal gap-8 pl-7 marker:font-bold marker:text-primary md:grid-cols-3 md:gap-10">
          {steps.map(({ title, text }) => (
            <li key={title} className="pl-2">
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="mt-2 text-base-content/75">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="trusted-owners" title="Rent from equipment owners">
        <div className="grid items-center gap-6 rounded-box bg-primary p-6 text-primary-content sm:p-8 md:grid-cols-[1.3fr_1fr]">
          <p className="max-w-xl text-lg">
            Every equipment detail page shows who listed the gear and what to check before booking.
            Owners can create an Equipment owner account to get started.
          </p>
          <div>
            <ul className="space-y-2">
              {["Owner name and contact details", "Condition, brand, and model", "Listing-specific rental terms"].map((text) => (
                <li key={text} className="flex items-center gap-2">
                  <FaCheck aria-hidden="true" className="shrink-0" /> {text}
                </li>
              ))}
            </ul>
            <Link href="/register" className="btn border-current bg-transparent text-primary-content hover:bg-primary-content hover:text-primary mt-5">
              Create an owner account
            </Link>
          </div>
        </div>
      </Section>

      <Section id="reviews" title="Example customer reviews" className="bg-base-100">
        <p className="-mt-4 mb-6 text-sm text-base-content/75">Illustrative reviews with fictional names and ratings.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {exampleReviews.map(({ name, role, quote, rating }) => (
            <figure key={name} className="flex flex-col gap-4 rounded-box border border-base-300 bg-base-200 p-5">
              <div role="img" aria-label={`${rating} out of 5 stars`} className="flex gap-1">
                {Array.from({ length: 5 }, (_, index) => (
                  <FaStar key={index} aria-hidden="true" className={index < rating ? "text-amber-600" : "text-base-content/25"} />
                ))}
              </div>
              <blockquote className="grow">“{quote}”</blockquote>
              <figcaption>
                <span className="block font-bold">{name}</span>
                <span className="text-sm text-base-content/75">{role}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </>
  );
}
