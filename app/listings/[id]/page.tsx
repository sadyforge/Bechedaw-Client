"use client";

import { use, useEffect, useState } from "react";
import { apiRequest } from "../../../lib/api/client";
import WishlistButton from "../../../components/wishlist-button";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type Listing = { _id: string; sellerId: string; title: string; description: string; priceMinor: number; currency: string; condition: string; location: string; status: string; images: string[] };
type SessionUser = { id?: string; role?: "admin" | "user" | "seller" };
type ReviewStats = { averageRating: number; totalReviews: number; ratingCounts: Record<1 | 2 | 3 | 4 | 5, number> };
type ListingReview = { _id: string; reviewer?: { name?: string }; rating: number; comment: string; createdAt: string };
type ReviewResponse = { items: ListingReview[]; stats: ReviewStats };

export default function ListingDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [listing, setListing] = useState<Listing | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState<ReviewResponse | null>(null);
  const [sellerReviews, setSellerReviews] = useState<{ stats: ReviewStats } | null>(null);
  const [reviewsError, setReviewsError] = useState("");
  const [sellerReviewsError, setSellerReviewsError] = useState("");

  useEffect(() => {
    apiRequest<Listing>(`/listings/${id}`).then((result) => setListing(result.data)).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Listing not found"));
    apiRequest<ReviewResponse>(`/listings/${id}/reviews`)
      .then((result) => setReviews(result.data))
      .catch((reason: unknown) => setReviewsError(reason instanceof Error ? reason.message : "Could not load listing reviews"));
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ user?: SessionUser | null }>) : null))
      .then((body) => setUser(body?.user ?? null))
      .catch(() => setUser(null));
  }, [id]);

  useEffect(() => {
    if (!listing?.sellerId) return;
    apiRequest<{ items: ListingReview[]; stats: ReviewStats }>(`/sellers/${listing.sellerId}/reviews`)
      .then((result) => setSellerReviews({ stats: result.data.stats }))
      .catch((reason: unknown) => setSellerReviewsError(reason instanceof Error ? reason.message : "Could not load seller rating"));
  }, [listing?.sellerId]);

  if (error) return <main className="pageShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><p className="stateMessage errorMessage">{error}</p></main>;
  if (!listing) return <main className="pageShell"><a className="brand" href="/">Bechedaw<span>.com</span></a><p className="stateMessage">Loading listing...</p></main>;

  const isSold = listing.status !== "active";
  const isOwner = Boolean(user?.id && listing.sellerId && String(user.id).trim() === String(listing.sellerId).trim());
  const isAdmin = user?.role === "admin";

  return <main className="pageShell">
    <header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/browse">Back to browse</a></header>
    <section className="detailCard">
      <div className="detailImage">{listing.images[0] ? <img src={listing.images[0]} alt={listing.title} /> : <span>Bechedaw</span>}</div>
      <div className="detailContent">
        <span className="condition">{listing.condition}</span><h1>{listing.title}</h1><p>{listing.description}</p>
        <strong className="detailPrice">{(listing.priceMinor / 100).toLocaleString()} {listing.currency}</strong><small>{listing.location}</small>
        <div className="detailActions">
          {isSold ? <button className="button" type="button" disabled>Sold out</button>
            : isOwner ? <button className="button" type="button" disabled>Your listing</button>
              : isAdmin ? <button className="button" type="button" disabled>Admin view</button>
                : <a className="button" href={`/checkout/${listing._id}`}>Buy now</a>}
          <WishlistButton listingId={listing._id} className="outlineButton detailWishlistButton" withLabel />
        </div>
        {isOwner && !isSold && <p className="fieldHint" style={{ marginTop: 12 }}>You cannot purchase your own listing.</p>}
      </div>
    </section>
    <section className="reviewSection">
      <div className="reviewSummary">
        <div><p className="eyebrow">Customer feedback</p><h2>Reviews for this listing</h2><strong>{reviews?.stats.averageRating.toFixed(1) ?? "0.0"} / 5</strong><span>{reviews?.stats.totalReviews ?? 0} visible reviews</span></div>
        <div className="reviewBreakdown">{[5, 4, 3, 2, 1].map((rating) => <span key={rating}>{rating} stars <strong>{reviews?.stats.ratingCounts[rating as 1 | 2 | 3 | 4 | 5] ?? 0}</strong></span>)}</div>
      </div>
      {sellerReviewsError ? <p className="errorMessage">{sellerReviewsError}</p> : <p className="sellerAverage">Seller overall rating: <strong>{sellerReviews?.stats.averageRating.toFixed(1) ?? "0.0"} / 5</strong> ({sellerReviews?.stats.totalReviews ?? 0} visible reviews)</p>}
      {reviewsError && <p className="errorMessage">{reviewsError}</p>}
      {reviews && reviews.items.length === 0 && <p className="reviewEmpty">No customer reviews for this listing yet.</p>}
      {reviews?.items.map((review) => <article className="publicReviewCard" key={review._id}>
        <div><strong>{review.reviewer?.name ?? "Buyer"}</strong><span>{review.rating} / 5 stars · {new Date(review.createdAt).toLocaleDateString()}</span></div>
        <p>{review.comment}</p>
      </article>)}
    </section>
  </main>;
}

