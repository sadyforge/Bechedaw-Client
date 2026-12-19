"use client";

import { FormEvent, useEffect, useState } from "react";
import { showToast } from "./toast";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

type Account = { name?: string; email?: string; image?: string | null; phone?: string; address?: string | Record<string, unknown>; role?: string; sellerStatus?: string };

export default function ProfileSettingsForm({ seller = false }: { seller?: boolean }) {
  const [account, setAccount] = useState<Account>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((body) => setAccount(body.user ?? {})).catch(() => setError("Could not load profile")); }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage(""); setError("");
    try {
      const form = new FormData(event.currentTarget);
      let image = account.image ?? null;
      const file = form.get("imageFile");
      if (file instanceof File && file.size > 0) {
        const uploadForm = new FormData(); uploadForm.append("file", file);
        const uploadResponse = await fetch(`${apiBaseUrl}/uploads/image`, { method: "POST", body: uploadForm });
        const uploadBody = await uploadResponse.json() as { data?: { url: string }; message?: string };
        if (!uploadResponse.ok || !uploadBody.data?.url) throw new Error(uploadBody.message || "Image upload failed");
        image = uploadBody.data.url;
      }
      const response = await fetch(`${authBaseUrl}/update-user`, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ name: form.get("name"), image, phone: form.get("phone"), address: form.get("address") }) });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Profile update failed");
      setMessage("Profile updated successfully");
      showToast("Profile updated successfully");
      setAccount((current) => ({ ...current, name: String(form.get("name") ?? current.name), image, phone: String(form.get("phone") ?? ""), address: String(form.get("address") ?? "") }));
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Profile update failed"); }
    finally { setSaving(false); }
  }

  const address = typeof account.address === "string" ? account.address : "";
  return <form className="profileForm" onSubmit={save}><div className="profileIdentity">{account.image ? <img src={account.image} alt="Profile" /> : <span>{(account.name ?? "U").slice(0, 1).toUpperCase()}</span>}<div><strong>{account.name || "Loading profile..."}</strong><small>{account.email}</small><em>{seller ? `${account.role ?? "seller"} · ${account.sellerStatus ?? "pending"}` : account.role ?? "user"}</em></div></div><label>Name<input name="name" defaultValue={account.name ?? ""} key={account.name} required /></label><label>Email<input value={account.email ?? ""} readOnly /></label><label>New profile image<input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp,image/gif" /></label><label>Phone<input name="phone" defaultValue={account.phone ?? ""} key={`phone-${account.phone}`} /></label><label>Address<textarea rows={4} name="address" defaultValue={address} key={`address-${address}`} /></label>{message && <p className="successMessage">{message}</p>}{error && <p className="errorMessage">{error}</p>}<button className="button" type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button></form>;
}
