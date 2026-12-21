"use client";

import { FormEvent, useEffect, useState } from "react";
import { showToast } from "./toast";
import { apiFetch } from "../lib/api/client";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

type Application = { businessName: string; businessDescription: string; status: string };

export default function BecomeSellerForm({ onSubmitted }: { onSubmitted?: () => void }) {
  const [application, setApplication] = useState<Application | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/seller-applications/mine", { auth: "required" })
      .then((response) => response.ok ? response.json() as Promise<{ data?: Application | null }> : null)
      .then((body) => setApplication(body?.data ?? null))
      .catch(() => undefined);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    // React clears event.currentTarget after an await; keep the form element up front.
    const formElement = event.currentTarget;
    try {
      const form = new FormData(formElement);
      const file = form.get("document");
      if (!(file instanceof File) || file.size === 0) throw new Error("Please upload your NID or supporting document");
      const uploadForm = new FormData();
      uploadForm.append("file", file);
      const uploadResponse = await fetch(`${apiBaseUrl}/uploads/image`, { method: "POST", body: uploadForm });
      const uploadBody = await uploadResponse.json() as { data?: { url: string }; message?: string };
      if (!uploadResponse.ok || !uploadBody.data?.url) throw new Error(uploadBody.message || "Document upload failed");

      const response = await apiFetch("/seller-applications", {
        auth: "required",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          businessName: form.get("businessName"),
          businessDescription: form.get("businessDescription"),
          documentUrl: uploadBody.data.url
        })
      });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Application submission failed");
      setMessage("Application submitted. Your buyer account stays active while it is reviewed.");
      showToast("Application submitted successfully");
      setApplication({ businessName: String(form.get("businessName")), businessDescription: String(form.get("businessDescription")), status: "pending" });
      formElement.reset();
      onSubmitted?.();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Application submission failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="dashboardForm" onSubmit={submit}>
      <p className="fieldHint">Your existing buyer account remains active while the application is reviewed.</p>
      {application && <p className="statusBadge">Latest application: {application.status}</p>}
      <label>Business name<input name="businessName" minLength={2} maxLength={120} required /></label>
      <label>Business description<textarea name="businessDescription" rows={5} minLength={10} maxLength={1000} required /></label>
      <label>NID / document upload<input type="file" name="document" accept="image/jpeg,image/png,image/webp,image/gif" required /></label>
      {message && <p className="successMessage">{message}</p>}
      {error && <p className="errorMessage">{error}</p>}
      <button className="button" type="submit" disabled={saving}>{saving ? "Submitting..." : "Submit application"}</button>
    </form>
  );
}
