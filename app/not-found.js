import Link from "next/link";

export default function NotFound() {
  return (
    <section className="auth-card">
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 text-base-content/75">This page may have moved or the address may be incorrect.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/" className="btn btn-primary">Back to home</Link>
        <Link href="/equipment" className="btn btn-ghost">Browse equipment</Link>
      </div>
    </section>
  );
}
