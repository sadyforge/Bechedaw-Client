"use client";

import { use, useEffect, useState } from "react";
import { apiRequest } from "../../../lib/api/client";

type Listing = { _id: string; title: string; description: string; priceMinor: number; currency: string; condition: string; location: string; images: string[] };

export default function ListingDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<Listing>(`/listings/${id}`).then((result) => setListing(result.data)).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Listing not found"));
  }, [id]);

  if (error) return <main className="pageShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><p className="stateMessage errorMessage">{error}</p></main>;
  if (!listing) return <main className="pageShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><p className="stateMessage">Loading listing...</p></main>;

  return <main className="pageShell"><header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/browse">Back to browse</a></header><section className="detailCard"><div className="detailImage">{listing.images[0] ? <img src={listing.images[0]} alt={listing.title} /> : <span>Bechedaw</span>}</div><div className="detailContent"><span className="condition">{listing.condition}</span><h1>{listing.title}</h1><p>{listing.description}</p><strong className="detailPrice">{(listing.priceMinor / 100).toLocaleString()} {listing.currency}</strong><small>{listing.location}</small><button className="button" type="button">Buy now</button></div></section></main>;
}

