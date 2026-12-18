import Link from "next/link";

export const metadata = { title: "Page not found | Bechedaw.com" };

export default function NotFound() {
  return (
    <main className="formShell">
      <Link className="brand" href="/">Bechedaw<span>.com</span></Link>
      <section className="formCard">
        <p className="eyebrow">404</p>
        <h1>We couldn&apos;t find that page</h1>
        <p className="fieldHint">The listing or page may have moved or no longer exists.</p>
        <div className="buttonRow">
          <Link className="button" href="/">Back to home</Link>
          <Link className="outlineButton" href="/browse">Browse listings</Link>
        </div>
      </section>
    </main>
  );
}
