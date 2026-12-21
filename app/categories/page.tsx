"use client";

import { useEffect, useState } from "react";
import SiteFooter from "../../components/site-footer";
import SiteNav from "../../components/site-nav";
import { apiRequest } from "../../lib/api/client";

type Category = { _id: string; name: string; image?: string | null };

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<Category[]>("/categories?activeOnly=true", { signal: controller.signal })
      .then((result) => setCategories(result.data))
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) {
          setError(reason instanceof Error ? reason.message : "Unable to load categories");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  return (
    <main className="shell">
      <SiteNav />
      <section className="pageIntro" aria-labelledby="categories-title">
        <p className="eyebrow">Explore the marketplace</p>
        <h1 id="categories-title">Browse by category</h1>
        <p>Choose a category to see matching listings.</p>
      </section>
      {loading && <p className="stateMessage" role="status">Loading categories...</p>}
      {!loading && error && <p className="stateMessage errorMessage" role="alert">{error}</p>}
      {!loading && !error && categories.length === 0 && <p className="stateMessage">No categories are available right now.</p>}
      {!error && categories.length > 0 && <section aria-label="Available categories" className="categoryGrid dedicatedCategoryGrid">
        {categories.map((category) => <a className="categoryCard" href={`/browse?category=${encodeURIComponent(category._id)}`} key={category._id}>
          {category.image ? <img alt="" loading="lazy" src={category.image} /> : <span aria-hidden="true" className="categoryInitial">{category.name.slice(0, 1)}</span>}
          <strong>{category.name}</strong><span aria-hidden="true">↗</span>
        </a>)}
      </section>}
      <SiteFooter />
    </main>
  );
}
