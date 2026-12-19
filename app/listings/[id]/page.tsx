"use client";

import { use, useEffect, useState } from "react";
import { apiRequest } from "../../../lib/api/client";
import WishlistButton from "../../../components/wishlist-button";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type Listing = { _id: string; sellerId: string; title: string; description: string; priceMinor: number; currency: string; condition: string; location: string; status: string; images: string[] };
type SessionUser = { id?: string; role?: "admin" | "user" | "seller" };

export default function ListingDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [listing, setListing] = useState<Listing | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<Listing>(`/listings/${id}`).then((result) => setListing(result.data)).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Listing not found"));
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ user?: SessionUser | null }>) : null))
      .then((body) => setUser(body?.user ?? null))
      .catch(() => setUser(null));
  }, [id]);

  if (error) return <main className="pageShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><p className="stateMessage errorMessage">{error}</p></main>;
  if (!listing) return <main className="pageShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><p className="stateMessage">Loading listing...</p></main>;

  const isSold = listing.status !== "active";
  const isOwner = Boolean(user?.id && listing.sellerId && String(user.id).trim() === String(listing.sellerId).trim());
  const isAdmin = user?.role === "admin";

  return <main className="pageShell"><header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/browse">Back to browse</a></header><section className="detailCard"><div className="detailImage">{listing.images[0] ? <img src={listing.images[0]} alt={listing.title} /> : <span>Bechedaw</span>}</div><div className="detailContent"><span className="condition">{listing.condition}</span><h1>{listing.title}</h1><p>{listing.description}</p><strong className="detailPrice">{(listing.priceMinor / 100).toLocaleString()} {listing.currency}</strong><small>{listing.location}</small>
    <div className="detailActions">
      {isSold ? (
        <button className="button" type="button" disabled>Sold out</button>
      ) : isOwner ? (
        <button className="button" type="button" disabled>Your listing</button>
      ) : isAdmin ? (
        <button className="button" type="button" disabled>Admin view</button>
      ) : (
        <a className="button" href={`/checkout/${listing._id}`}>Buy now</a>
      )}
      <WishlistButton listingId={listing._id} className="outlineButton detailWishlistButton" withLabel />
    </div>
    {isOwner && !isSold && <p className="fieldHint" style={{ marginTop: 12 }}>You cannot purchase your own listing.</p>}
    </div></section></main>;
}

