"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api/client";
import WishlistButton from "../../components/wishlist-button";

type Listing = { _id: string; title: string; description: string; priceMinor: number; currency: string; condition: string; location: string; images: string[] };

export default function BrowsePage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(input.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    apiRequest<Listing[]>(`/listings?search=${encodeURIComponent(search)}&page=1&limit=12`, { signal: controller.signal })
      .then((result) => setListings(result.data))
      .catch((reason: unknown) => { if (!(reason instanceof DOMException && reason.name === "AbortError")) setError(reason instanceof Error ? reason.message : "Unable to load listings"); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [search]);

  return (
    <main className="pageShell">
      <header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/">Home</a></header>
      <section className="pageIntro"><p className="eyebrow">The marketplace</p><h1>Browse good things, ready for a second life.</h1><p>Search active listings from verified marketplace sellers.</p></section>
      <label className="searchBox"><span>Search listings</span><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Try phone, furniture, books..." /></label>
      {loading && <p className="stateMessage">Loading listings...</p>}
      {!loading && error && <p className="stateMessage errorMessage">{error}. Start the backend and try again.</p>}
      {!loading && !error && listings.length === 0 && <p className="stateMessage">{search ? `No listings match “${search}”. Try a different word.` : "No active listings found yet."}</p>}
      <section className="listingGrid">
        {listings.map((listing) => <article className="listingCard" key={listing._id}>
          <a className="listingCardLink" href={`/listings/${listing._id}`}>
            <div className="listingImage">{listing.images[0] ? <img src={listing.images[0]} alt={listing.title} /> : <span>Bechedaw</span>}</div>
            <div className="listingCardBody"><span className="condition">{listing.condition}</span><h2>{listing.title}</h2><p>{listing.description}</p><strong>{(listing.priceMinor / 100).toLocaleString()} {listing.currency}</strong><small>{listing.location}</small></div>
          </a>
          <WishlistButton listingId={listing._id} className="listingWishlistButton" />
        </article>)}
      </section>
    </main>
  );
}

