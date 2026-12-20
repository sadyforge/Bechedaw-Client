"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  clearSavedAccountRestriction,
  readRestrictionResponse,
  readSavedAccountRestriction,
  saveAccountRestriction
} from "../../lib/account-restriction";
import type { AccountRestriction } from "../../lib/account-restriction";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

function formatDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function AccountRestrictedPage() {
  const router = useRouter();
  const [restriction, setRestriction] = useState<AccountRestriction | null>(null);

  useEffect(() => {
    let active = true;
    setRestriction(readSavedAccountRestriction());
    fetch(`${apiBaseUrl}/auth/access`, { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!active) return;
        if (response.ok) {
          clearSavedAccountRestriction();
          router.replace("/dashboard");
          return;
        }
        const currentRestriction = readRestrictionResponse(body);
        if (response.status === 403 && currentRestriction) {
          saveAccountRestriction(currentRestriction);
          setRestriction(currentRestriction);
        } else if (response.status === 401) {
          clearSavedAccountRestriction();
          setRestriction(null);
        }
      })
      .catch((error: unknown) => {
        console.warn("Could not refresh account restriction status", error);
      });
    return () => { active = false; };
  }, [router]);

  const banned = restriction?.code === "ACCOUNT_BANNED";
  const reason = banned ? restriction.banReason : restriction?.suspensionReason;
  const dateLabel = banned ? "Restriction date" : "Suspended until";
  const dateValue = banned ? restriction?.bannedAt : restriction?.suspensionUntil;
  const formattedDate = formatDate(dateValue);

  return (
    <main className="formShell accountRestrictionShell">
      <Link className="brand" href="/">Bechedaw<span>.com</span></Link>
      <section className="formCard accountRestrictionCard" aria-live="polite">
        <p className="eyebrow">Account access</p>
        <h1>{banned ? "This account has been banned" : restriction ? "This account is temporarily suspended" : "Account access is restricted"}</h1>
        <p className="fieldHint">
          {banned
            ? "You can't access account features with this account. Public marketplace pages remain available."
            : restriction
              ? "Account access is unavailable until the suspension ends. Public marketplace pages remain available."
              : "You can't access account features right now. Public marketplace pages remain available."}
        </p>
        {reason || formattedDate ? (
          <dl className="accountRestrictionDetails">
            {reason ? <div><dt>Reason</dt><dd>{reason}</dd></div> : null}
            {formattedDate ? <div><dt>{dateLabel}</dt><dd>{formattedDate}</dd></div> : null}
          </dl>
        ) : null}
        <div className="buttonRow">
          <Link className="button" href="/">Back to home</Link>
        </div>
      </section>
    </main>
  );
}
