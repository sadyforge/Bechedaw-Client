"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api/client";
import ListingCard, { type ListingCardData } from "../../components/listing-card";

export default function BrowsePage() {
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [queryReady, setQueryReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialSearch = params.get("search") ?? "";
    setInput(initialSearch);
    setSearch(initialSearch.trim());
    setCategory(params.get("category") ?? "");
    setQueryReady(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(input.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    if (!queryReady) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    apiRequest<ListingCardData[]>(`/listings?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}&page=1&limit=12`, { signal: controller.signal })
      .then((result) => setListings(result.data))
      .catch((reason: unknown) => { if (!(reason instanceof DOMException && reason.name === "AbortError")) setError(reason instanceof Error ? reason.message : "Unable to load listings"); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [search, category, queryReady]);

  return (
    <main className="pageShell">
      <header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/">Home</a></header>
      <section className="pageIntro"><p className="eyebrow">The marketplace</p><h1>Browse good things, ready for a second life.</h1><p>Search active listings from verified marketplace sellers.</p></section>
      <label className="searchBox"><span>Search listings</span><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Try phone, furniture, books..." /></label>
      {loading && <p className="stateMessage">Loading listings...</p>}
      {!loading && error && <p className="stateMessage errorMessage">{error}. Start the backend and try again.</p>}
      {!loading && !error && listings.length === 0 && <p className="stateMessage">{search ? `No listings match “${search}”. Try a different word.` : "No active listings found yet."}</p>}
      <section className="listingGrid">
        {listings.map((listing) => <ListingCard key={listing._id} listing={listing} />)}
      </section>
    </main>
  );
}

