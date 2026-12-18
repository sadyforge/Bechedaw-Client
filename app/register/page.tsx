"use client";

import { FormEvent, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";
const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

export default function RegisterPage() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [registrationIntent, setRegistrationIntent] = useState<"buy" | "sell" | "admin">("buy");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError(""); setUploading(true);
    try {
      const form = new FormData(event.currentTarget);
      const file = form.get("profileImageFile");
      if (!(file instanceof File) || file.size === 0) throw new Error("Profile image is required");
      const uploadForm = new FormData(); uploadForm.append("file", file);
      const uploadResponse = await fetch(`${apiBaseUrl}/uploads/image`, { method: "POST", body: uploadForm });
      const uploadBody = await uploadResponse.json() as { message: string; data?: { url: string } };
      if (!uploadResponse.ok || !uploadBody.data?.url) throw new Error(uploadBody.message || "Image upload failed");
      form.delete("profileImageFile");
      const response = await fetch(`${apiBaseUrl}/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(form.entries()), image: uploadBody.data.url }) });
      const body = await response.json() as { message: string };
      if (!response.ok) throw new Error(body.message || "Registration failed");
      const loginResponse = await fetch(`${authBaseUrl}/sign-in/email`, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      if (!loginResponse.ok) throw new Error("Account created, but automatic login failed. Please log in manually.");
      window.localStorage.setItem("bechedaw-toast", body.message || "Account created successfully");
      window.location.assign("/");
    } catch (submitError) { setError(submitError instanceof Error ? submitError.message : "Registration failed"); }
    finally { setUploading(false); }
  }

  return <main className="formShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><form className="formCard" onSubmit={submit}><p className="eyebrow">Join the community</p><h1>Create your account</h1><fieldset className="roleField roleFieldTop"><legend>Choose your account type</legend><input type="hidden" name="registrationIntent" value={registrationIntent} /><div className="roleChoices roleChoicesThree"><button className={`roleChoice ${registrationIntent === "buy" ? "selected" : ""}`} type="button" onClick={() => setRegistrationIntent("buy")}><span>Buyer</span><small>Browse and buy useful goods.</small></button><button className={`roleChoice ${registrationIntent === "sell" ? "selected" : ""}`} type="button" onClick={() => setRegistrationIntent("sell")}><span>Seller</span><small>Apply to sell after approval.</small></button><button className={`roleChoice adminChoice ${registrationIntent === "admin" ? "selected" : ""}`} type="button" onClick={() => setRegistrationIntent("admin")}><span>Admin</span><small>Manage the marketplace.</small></button></div></fieldset><label>Name<input name="name" required minLength={2} /></label><label>Email<input name="email" type="email" required /></label><label>Password<input name="password" type="password" minLength={6} required /></label><label>Profile image<input name="profileImageFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif" required /></label><p className="fieldHint">JPG, PNG, WEBP or GIF; maximum 5 MB.</p>{registrationIntent === "sell" && <section className="sellerFields"><p className="fieldHint">Seller details for your approval application</p><label>Business name<input name="businessName" required /></label><label>Business description<textarea name="businessDescription" rows={4} required /></label></section>}<button className="button submitButton" type="submit" disabled={uploading}>{uploading ? "Creating account..." : "Create account"}</button>{message && <p className="successMessage">{message}</p>}{error && <p className="errorMessage">{error}</p>}<p className="formFoot">Already registered? <a href="/login">Log in</a></p></form></main>;
}
