import Link from "next/link";

export const metadata = { title: "Unauthorized | Bechedaw.com" };

export default function UnauthorizedPage() {
  return (
    <main className="formShell">
      <Link className="brand" href="/">Bechedaw<span>.com</span></Link>
      <section className="formCard">
        <p className="eyebrow">Access denied</p>
        <h1>You don&apos;t have access to this page</h1>
        <p className="fieldHint">This area is reserved for a different account role. Sign in with an account that has access, or return to the marketplace.</p>
        <div className="buttonRow">
          <Link className="button" href="/">Back to home</Link>
          <Link className="outlineButton" href="/login">Log in</Link>
        </div>
      </section>
    </main>
  );
}
