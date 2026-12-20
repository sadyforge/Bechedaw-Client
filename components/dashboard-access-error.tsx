"use client";

import Link from "next/link";

export default function DashboardAccessError() {
  return (
    <main className="stateMessage pageShell" role="alert">
      <h1>Unable to verify account access</h1>
      <p>Access could not be checked. Please try again in a moment.</p>
      <div className="buttonRow">
        <button className="button" type="button" onClick={() => window.location.reload()}>Try again</button>
        <Link className="outlineButton" href="/">Back to home</Link>
      </div>
    </main>
  );
}
