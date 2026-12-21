import assert from "node:assert/strict";
import test from "node:test";
import { apiFetch } from "./client";

const originalFetch = globalThis.fetch;

test("public API requests do not request or send a JWT", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response("{}", { status: 200 });
  }) as typeof fetch;

  try {
    await apiFetch("/listings");
    assert.equal(calls.length, 1);
    assert.match(calls[0]!.url, /\/api\/v1\/listings$/);
    assert.equal(new Headers(calls[0]!.init?.headers).has("Authorization"), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("protected API requests obtain the Better Auth JWT and send it as a Bearer token", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    return url.endsWith("/token")
      ? new Response(JSON.stringify({ token: "signed-access-token" }), { status: 200 })
      : new Response("{}", { status: 200 });
  }) as typeof fetch;

  try {
    await apiFetch("/orders", { auth: "required" });
    assert.equal(calls.length, 2);
    assert.match(calls[0]!.url, /\/api\/auth\/token$/);
    assert.equal(calls[0]!.init?.credentials, "include");
    assert.equal(new Headers(calls[1]!.init?.headers).get("Authorization"), "Bearer signed-access-token");
    assert.equal(calls[1]!.url.includes("signed-access-token"), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("protected API requests fail closed when Better Auth cannot provide a JWT", async () => {
  const calls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return new Response("{}", { status: 401 });
  }) as typeof fetch;

  try {
    await assert.rejects(apiFetch("/orders", { auth: "required" }), /Sign in is required/);
    assert.equal(calls.length, 1);
    assert.match(calls[0]!, /\/api\/auth\/token$/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
