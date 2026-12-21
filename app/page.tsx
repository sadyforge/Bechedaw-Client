"use client";

import { useEffect, useState } from "react";
import ListingCard, { type ListingCardData } from "../components/listing-card";
import Reveal from "../components/reveal";
import SiteNav from "../components/site-nav";
import SiteFooter from "../components/site-footer";
import { apiRequest } from "../lib/api/client";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";
type SessionUser = { role?: "admin" | "user" | "seller"; sellerStatus?: string };

export default function HomePage() {
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [categories, setCategories] = useState<Array<{ _id: string; name: string; image?: string | null }>>([]);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [testimonials, setTestimonials] = useState<Array<{
    _id: string;
    rating: number;
    comment: string;
    listingName: string;
    reviewer: { name: string; image: string | null };
  }>>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [errors, setErrors] = useState<{ listings?: string; categories?: string; testimonials?: string }>({});

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    void apiRequest<ListingCardData[]>("/listings?featured=true&page=1&limit=6", options)
      .then((response) => setListings(response.data))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setErrors((current) => ({ ...current, listings: error instanceof Error ? error.message : "Unable to load featured listings" }));
        }
      })
      .finally(() => { if (!controller.signal.aborted) setListingsLoading(false); });

    void apiRequest<Array<{ _id: string; name: string; image?: string | null }>>("/categories?activeOnly=true", options)
      .then((response) => setCategories(response.data))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setErrors((current) => ({ ...current, categories: error instanceof Error ? error.message : "Unable to load categories" }));
        }
      })
      .finally(() => { if (!controller.signal.aborted) setCategoriesLoading(false); });

    void fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { user?: SessionUser | null } | null) => setSessionUser(body?.user ?? null))
      .catch(() => setSessionUser(null));

    void apiRequest<Array<{
      _id: string;
      rating: number;
      comment: string;
      listingName: string;
      reviewer: { name: string; image: string | null };
    }>>("/testimonials", options)
      .then((response) => setTestimonials(response.data))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setErrors((current) => ({ ...current, testimonials: error instanceof Error ? error.message : "Unable to load customer reviews" }));
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <main className="shell">
      <SiteNav />

      <section className="hero">
        <p className="eyebrow">A better way to give good things a second life</p>
        <h1>Find useful things. Sell what you no longer need.</h1>
        <p className="heroCopy">
          Bechedaw connects communities through verified sellers, honest listings, and secure checkout.
        </p>
        <div className="heroActions">
          <a className="button" href="/browse">Explore listings</a>
          <a className="outlineButton" href="/assistant">Ask the AI assistant</a>
          <a className="outlineButton" href="/register">Start selling</a>
        </div>
      </section>

      <Reveal><section className="homeSection" aria-labelledby="featured-heading">
        <div className="sectionHeading">
          <div><p className="eyebrow">Good finds, chosen for you</p><h2 id="featured-heading">Featured listings</h2></div>
          <a className="textButton" href="/browse">Browse all listings <span aria-hidden="true">↗</span></a>
        </div>
        {listingsLoading && <div className="listingGrid" role="status" aria-label="Loading featured listings">
          {[0, 1, 2].map((item) => <div className="listingCard skeletonCard" key={item} aria-hidden="true">
            <div className="listingImage skeletonBlock" />
            <div className="listingCardBody">
              <div className="skeletonLine skeletonBadge" />
              <div className="skeletonLine skeletonTitle" />
              <div className="skeletonLine" />
              <div className="skeletonLine skeletonShort" />
            </div>
          </div>)}
        </div>}
        {!listingsLoading && errors.listings && <p className="stateMessage errorMessage" role="alert">{errors.listings}</p>}
        {!listingsLoading && !errors.listings && listings.length === 0 && <p className="stateMessage">No featured listings are available right now.</p>}
        {!errors.listings && listings.length > 0 && <div className="listingGrid">{listings.map((listing) => <ListingCard key={listing._id} listing={listing} />)}</div>}
      </section></Reveal>

      <Reveal><section className="homeSection" aria-labelledby="categories-heading">
        <div className="sectionHeading">
          <div><p className="eyebrow">Explore the marketplace</p><h2 id="categories-heading">Popular categories</h2></div>
        </div>
        {categoriesLoading && <div className="categoryGrid" role="status" aria-label="Loading categories">
          {[0, 1, 2, 3, 4].map((item) => <div className="categoryCard skeletonCard" key={item} aria-hidden="true">
            <span className="categoryInitial skeletonBlock" />
            <span className="skeletonLine skeletonCategoryName" />
          </div>)}
        </div>}
        {!categoriesLoading && errors.categories && <p className="stateMessage errorMessage" role="alert">{errors.categories}</p>}
        {!categoriesLoading && !errors.categories && categories.length === 0 && <p className="stateMessage">No categories are available right now.</p>}
        {!errors.categories && categories.length > 0 && <div className="categoryGrid">
          {categories.map((category) => <a className="categoryCard" href={`/browse?category=${encodeURIComponent(category._id)}`} key={category._id}>
            {category.image ? <img src={category.image} alt="" /> : <span className="categoryInitial" aria-hidden="true">{category.name.slice(0, 1)}</span>}
            <strong>{category.name}</strong><span aria-hidden="true">↗</span>
          </a>)}
        </div>}
      </section></Reveal>

      <Reveal><section className="homeSection howSection" id="how-it-works" aria-labelledby="how-heading">
        <div className="sectionHeading">
          <div><p className="eyebrow">Simple by design</p><h2 id="how-heading">How Bechedaw works</h2></div>
        </div>
        <div className="featureGrid">
          <article><span>01</span><h3>Create your account</h3><p>Join as a buyer or begin your seller application.</p></article>
          <article><span>02</span><h3>Discover or list</h3><p>Browse real listings or submit your own for moderation.</p></article>
          <article><span>03</span><h3>Pay securely</h3><p>Complete a protected Stripe Checkout payment.</p></article>
          <article><span>04</span><h3>Receive and review</h3><p>Once your order is delivered, share a review of the product.</p></article>
        </div>
      </section></Reveal>

      <Reveal><section className="homeSection trustSection" aria-labelledby="trust-heading">
        <div className="sectionHeading">
          <div><p className="eyebrow">A marketplace with care</p><h2 id="trust-heading">Why choose Bechedaw?</h2></div>
        </div>
        <div className="trustGrid">
          <article><span aria-hidden="true">✓</span><h3>Verified sellers</h3><p>Seller applications are reviewed before marketplace privileges are approved.</p></article>
          <article><span aria-hidden="true">⌕</span><h3>Moderated listings</h3><p>Listings are checked before they become available to buyers.</p></article>
          <article><span aria-hidden="true">◇</span><h3>Secure payments</h3><p>Checkout is handled through a protected payment flow.</p></article>
          <article><span aria-hidden="true">☆</span><h3>Community reviews</h3><p>Buyers can share feedback after a paid order is delivered.</p></article>
          <article><span aria-hidden="true">✦</span><h3>AI shopping assistant</h3><p>Get help finding the right item with Bechedaw’s AI assistant.</p></article>
        </div>
      </section></Reveal>

      {testimonials.length > 0 && <Reveal><section className="homeSection testimonialsSection" aria-labelledby="testimonials-heading">
        <div className="sectionHeading">
          <div><p className="eyebrow">From our community</p><h2 id="testimonials-heading">Customer testimonials</h2></div>
        </div>
        <div className="testimonialGrid">
          {testimonials.map((testimonial) => <article className="testimonialCard" key={testimonial._id}>
            <p className="testimonialRating" aria-label={`Rated ${testimonial.rating} out of 5`}>{"★".repeat(testimonial.rating)}{"☆".repeat(5 - testimonial.rating)}</p>
            <blockquote>“{testimonial.comment}”</blockquote>
            <div className="testimonialAuthor">
              {testimonial.reviewer.image && <img src={testimonial.reviewer.image} alt="" />}
              <div><strong>{testimonial.reviewer.name}</strong><span>Buyer · {testimonial.listingName}</span></div>
            </div>
          </article>)}
        </div>
      </section></Reveal>}
      {errors.testimonials && <p className="homeDataError" role="alert">Customer reviews could not be loaded: {errors.testimonials}</p>}

      <Reveal><section className="sellerCta" aria-labelledby="seller-cta-heading">
        <div><p className="eyebrow">Make room for something new</p><h2 id="seller-cta-heading">Have something to sell?</h2><p>Turn your unused products into cash — join the community and start selling with Bechedaw.</p></div>
        <a className="button" href={sessionUser?.role === "seller" && sessionUser.sellerStatus === "approved" ? "/dashboard/seller/listings/create" : "/register"}>Start selling now <span aria-hidden="true">↗</span></a>
      </section></Reveal>

      <SiteFooter />
    </main>
  );
}

