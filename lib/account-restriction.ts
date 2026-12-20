export type AccountRestrictionCode = "ACCOUNT_BANNED" | "ACCOUNT_SUSPENDED";

export type AccountRestriction = {
  code: AccountRestrictionCode;
  banReason?: string | null;
  bannedAt?: string | null;
  suspensionReason?: string | null;
  suspensionUntil?: string | null;
};

const storageKey = "bechedaw-account-restriction";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

export function readRestrictionResponse(value: unknown): AccountRestriction | null {
  if (!isRecord(value) || !isRecord(value.data)) return null;
  const data = value.data;
  if (value.code === "ACCOUNT_BANNED") {
    return {
      code: value.code,
      banReason: nullableString(data.banReason),
      bannedAt: nullableString(data.bannedAt)
    };
  }
  if (value.code === "ACCOUNT_SUSPENDED") {
    return {
      code: value.code,
      suspensionReason: nullableString(data.suspensionReason),
      suspensionUntil: nullableString(data.suspensionUntil)
    };
  }
  return null;
}

export function saveAccountRestriction(restriction: AccountRestriction): void {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(restriction));
  } catch (error) {
    console.warn("Could not save account restriction details for this session", error);
  }
}

export function readSavedAccountRestriction(): AccountRestriction | null {
  try {
    const saved = window.sessionStorage.getItem(storageKey);
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (!isRecord(parsed)) return null;
    if (parsed.code === "ACCOUNT_BANNED") {
      return {
        code: parsed.code,
        banReason: nullableString(parsed.banReason),
        bannedAt: nullableString(parsed.bannedAt)
      };
    }
    if (parsed.code === "ACCOUNT_SUSPENDED") {
      return {
        code: parsed.code,
        suspensionReason: nullableString(parsed.suspensionReason),
        suspensionUntil: nullableString(parsed.suspensionUntil)
      };
    }
    return null;
  } catch (error) {
    console.warn("Could not read account restriction details for this session", error);
    return null;
  }
}

export function clearSavedAccountRestriction(): void {
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch (error) {
    console.warn("Could not clear account restriction details for this session", error);
  }
}
