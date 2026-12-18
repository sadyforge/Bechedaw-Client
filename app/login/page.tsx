"use client";

import { FormEvent, useState } from "react";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

export default function LoginPage() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const response = await fetch(`${authBaseUrl}/sign-in/email`, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(data) });
    const body = await response.json() as { message?: string; error?: { message?: string } };
    if (!response.ok) { setError(body.error?.message ?? body.message ?? "Login failed"); return; }
    window.localStorage.setItem("bechedaw-toast", "Login successful");
    window.location.assign("/dashboard");
  }
  return <main className="formShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><form className="formCard" onSubmit={submit}><p className="eyebrow">Welcome back</p><h1>Log in</h1><label>Email<input name="email" type="email" required /></label><label>Password<input name="password" type="password" required /></label><button className="button" type="submit">Log in</button>{message && <p className="successMessage">{message}</p>}{error && <p className="errorMessage">{error}</p>}<p className="formFoot">New here? <a href="/register">Create an account</a></p></form></main>;
}

