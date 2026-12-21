"use client";

import WishlistButton from "./wishlist-button";

export type ListingCardData = {
  _id: string;
  title: string;
  description: string;
  priceMinor: number;
  currency: string;
  condition: string;
  location: string;
  images: string[];
  categoryName?: string | null;
};

export default function ListingCard({ listing }: { listing: ListingCardData }) {
  return (
    <article className="listingCard">
      <a className="listingCardLink" href={`/listings/${listing._id}`}>
        <div className="listingImage">{listing.images[0] ? <img src={listing.images[0]} alt={listing.title} loading="lazy" /> : <span>Bechedaw</span>}</div>
        <div className="listingCardBody">
          <div className="listingCardMeta">
            <span className="condition">{listing.condition}</span>
            {listing.categoryName && <span className="listingCategory">{listing.categoryName}</span>}
          </div>
          <h3>{listing.title}</h3>
          <p>{listing.description}</p>
          <strong>{(listing.priceMinor / 100).toLocaleString()} {listing.currency}</strong>
          <small>{listing.location}</small>
          <span className="viewDetailsButton" aria-hidden="true">View details <span>↗</span></span>
        </div>
      </a>
      <WishlistButton listingId={listing._id} className="listingWishlistButton" />
    </article>
  );
}
