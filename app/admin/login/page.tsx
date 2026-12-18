"use client";

import { FormEvent, useState } from "react";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

export default function AdminLoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch(`${authBaseUrl}/sign-in/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });
      const body = await response.json() as { message?: string; error?: { message?: string } };
      if (!response.ok) throw new Error(body.error?.message ?? body.message ?? "Admin login failed");

      const sessionResponse = await fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" });
      const session = await sessionResponse.json() as { user?: { role?: string } };
      if (session.user?.role !== "admin") {
        await fetch(`${authBaseUrl}/sign-out`, { method: "POST", credentials: "include" });
        throw new Error("This account does not have admin access");
      }

      window.localStorage.setItem("bechedaw-toast", "Admin login successful");
      window.location.assign("/dashboard/admin");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Admin login failed");
    } finally {
      setLoading(false);
    }
  }

  return <main className="formShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><form className="formCard" onSubmit={submit}><p className="eyebrow">Restricted access</p><h1>Admin login</h1><p className="fieldHint">Only provisioned administrator accounts can continue.</p><label>Email<input name="email" type="email" required /></label><label>Password<input name="password" type="password" required /></label><button className="button submitButton" type="submit" disabled={loading}>{loading ? "Checking access..." : "Login as admin"}</button>{error && <p className="errorMessage">{error}</p>}<p className="formFoot"><a href="/login">Back to user login</a></p></form></main>;
}
