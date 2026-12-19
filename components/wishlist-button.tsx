"use client";

import { useState } from "react";
import { useWishlist } from "./wishlist-context";

type Props = {
  listingId: string;
  className?: string;
  withLabel?: boolean;
};

export default function WishlistButton({ listingId, className = "", withLabel = false }: Props) {
  const { isSaved, toggle, ready } = useWishlist();
  const [busy, setBusy] = useState(false);
  const saved = isSaved(listingId);

  async function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    setBusy(true);
    try { await toggle(listingId); }
    finally { setBusy(false); }
  }

  return (
    <button
      className={`wishlistButton${saved ? " saved" : ""}${className ? ` ${className}` : ""}`}
      type="button"
      disabled={busy || !ready}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={saved}
      title={saved ? "Remove from wishlist" : "Add to wishlist"}
      onClick={handleClick}
    >
      <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
      {withLabel && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
