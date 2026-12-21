"use client";

import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api/client";
import ListingCard, { type ListingCardData } from "../../components/listing-card";

type Category = { _id: string; name: string };
type ListingMeta = { page: number; limit: number; total: number; totalPage: number };

const CONDITIONS = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like new" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" }
] as const;

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "popular", label: "Most popular" }
] as const;

const SORT_VALUES = SORTS.map((sort) => sort.value);
const CONDITION_VALUES = CONDITIONS.map((condition) => condition.value);
const PAGE_LIMIT = 12;

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function priceToMinor(value: string): number | null {
  const parsed = Number(value);
  if (!value.trim() || !Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100);
}

export default function BrowsePage() {
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [meta, setMeta] = useState<ListingMeta | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [location, setLocation] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<string>("newest");
  const [page, setPage] = useState(1);

  const [queryReady, setQueryReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const debouncedSearch = useDebouncedValue(searchInput.trim(), 250);
  const debouncedLocation = useDebouncedValue(locationInput.trim(), 250);
  const debouncedMinPrice = useDebouncedValue(minPriceInput.trim(), 400);
  const debouncedMaxPrice = useDebouncedValue(maxPriceInput.trim(), 400);

  useEffect(() => { setSearch(debouncedSearch); }, [debouncedSearch]);
  useEffect(() => { setLocation(debouncedLocation); }, [debouncedLocation]);
  useEffect(() => { setMinPrice(debouncedMinPrice); }, [debouncedMinPrice]);
  useEffect(() => { setMaxPrice(debouncedMaxPrice); }, [debouncedMaxPrice]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialSearch = params.get("search") ?? "";
    setSearchInput(initialSearch);
    setSearch(initialSearch.trim());
    setCategory(params.get("category") ?? "");
    const initialCondition = params.get("condition") ?? "";
    setCondition(CONDITION_VALUES.includes(initialCondition as (typeof CONDITION_VALUES)[number]) ? initialCondition : "");
    const initialLocation = params.get("location") ?? "";
    setLocationInput(initialLocation);
    setLocation(initialLocation.trim());
    const initialMin = params.get("minPrice") ?? "";
    const initialMax = params.get("maxPrice") ?? "";
    setMinPriceInput(initialMin);
    setMaxPriceInput(initialMax);
    setMinPrice(initialMin);
    setMaxPrice(initialMax);
    const initialSort = params.get("sort") ?? "newest";
    setSort(SORT_VALUES.includes(initialSort as (typeof SORT_VALUES)[number]) ? initialSort : "newest");
    const initialPage = Number(params.get("page") ?? "1");
    setPage(Number.isFinite(initialPage) && initialPage > 0 ? Math.floor(initialPage) : 1);
    setQueryReady(true);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<Category[]>("/categories?activeOnly=true", { signal: controller.signal })
      .then((result) => setCategories(result.data))
      .catch(() => { /* Category filter simply stays empty if categories fail to load */ });
    return () => controller.abort();
  }, []);

  const filterKey = useMemo(() => JSON.stringify({ search, category, condition, location, minPrice, maxPrice, sort }), [search, category, condition, location, minPrice, maxPrice, sort]);
  const [appliedFilterKey, setAppliedFilterKey] = useState(filterKey);
  if (appliedFilterKey !== filterKey) {
    setAppliedFilterKey(filterKey);
    setPage(1);
  }

  const minMinor = priceToMinor(minPrice);
  const maxMinor = priceToMinor(maxPrice);
  const priceRangeInvalid = minMinor !== null && maxMinor !== null && minMinor > maxMinor;

  useEffect(() => {
    if (!queryReady) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (condition) params.set("condition", condition);
    if (location) params.set("location", location);
    if (!priceRangeInvalid) {
      if (minMinor !== null) params.set("minPrice", String(minMinor));
      if (maxMinor !== null) params.set("maxPrice", String(maxMinor));
    }
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));

    apiRequest<ListingCardData[]>(`/listings?${params.toString()}`, { signal: controller.signal })
      .then((result) => {
        setListings(result.data);
        setMeta((result.meta as ListingMeta | undefined) ?? null);
      })
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) {
          setError(reason instanceof Error ? reason.message : "Unable to load listings");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [search, category, condition, location, minPrice, maxPrice, minMinor, maxMinor, priceRangeInvalid, sort, page, queryReady]);

  useEffect(() => {
    if (!queryReady) return;
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (condition) params.set("condition", condition);
    if (location) params.set("location", location);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (sort !== "newest") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    window.history.replaceState(null, "", query ? `/browse?${query}` : "/browse");
  }, [search, category, condition, location, minPrice, maxPrice, sort, page, queryReady]);

  const categoryName = (id: string) => categories.find((item) => item._id === id)?.name ?? "Category";
  const conditionLabel = (value: string) => CONDITIONS.find((item) => item.value === value)?.label ?? value;
  const sortLabel = (value: string) => SORTS.find((item) => item.value === value)?.label ?? value;

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (search) activeChips.push({ key: "search", label: `“${search}”`, clear: () => { setSearchInput(""); setSearch(""); } });
  if (category) activeChips.push({ key: "category", label: categoryName(category), clear: () => setCategory("") });
  if (condition) activeChips.push({ key: "condition", label: conditionLabel(condition), clear: () => setCondition("") });
  if (location) activeChips.push({ key: "location", label: location, clear: () => { setLocationInput(""); setLocation(""); } });
  if (minPrice) activeChips.push({ key: "minPrice", label: `Min BDT ${minPrice}`, clear: () => setMinPriceInput("") });
  if (maxPrice) activeChips.push({ key: "maxPrice", label: `Max BDT ${maxPrice}`, clear: () => setMaxPriceInput("") });

  const hasActiveFilters = activeChips.length > 0 || sort !== "newest";
  const clearAllFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setCondition("");
    setLocationInput("");
    setLocation("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
  };

  const totalPages = meta?.totalPage ?? 0;
  const totalResults = meta?.total ?? 0;

  return (
    <main className="pageShell">
      <header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/">Home</a></header>
      <section className="pageIntro"><p className="eyebrow">The marketplace</p><h1>Browse good things, ready for a second life.</h1><p>Search active listings from verified marketplace sellers.</p></section>

      <div className="searchBox searchBoxRow">
        <label className="searchBoxField"><span>Search listings</span>
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") { setSearch(searchInput.trim()); setSearchInput(searchInput.trim()); } }}
            placeholder="Try phone, furniture, books..."
          />
        </label>
        {searchInput && <button type="button" className="searchClear" aria-label="Clear search" onClick={() => { setSearchInput(""); setSearch(""); }}>×</button>}
      </div>

      <section className="browseFilters" aria-label="Listing filters">
        <label className="filterField"><span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
        </label>
        <label className="filterField"><span>Condition</span>
          <select value={condition} onChange={(event) => setCondition(event.target.value)}>
            <option value="">Any condition</option>
            {CONDITIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label className="filterField"><span>Location</span>
          <input value={locationInput} onChange={(event) => setLocationInput(event.target.value)} placeholder="e.g. Dhaka" />
        </label>
        <label className="filterField"><span>Min price (BDT)</span>
          <input type="number" min="0" step="0.01" value={minPriceInput} onChange={(event) => setMinPriceInput(event.target.value)} placeholder="0" />
        </label>
        <label className="filterField"><span>Max price (BDT)</span>
          <input type="number" min="0" step="0.01" value={maxPriceInput} onChange={(event) => setMaxPriceInput(event.target.value)} placeholder="Any" />
        </label>
        <label className="filterField"><span>Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            {SORTS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
      </section>
      {priceRangeInvalid && <p className="filterHint errorMessage">Minimum price cannot be higher than maximum price. Price filter is paused until the range is valid.</p>}

      {hasActiveFilters && (
        <div className="activeFilters" aria-label="Active filters">
          {activeChips.map((chip) => (
            <button key={chip.key} type="button" className="filterChip" onClick={chip.clear} aria-label={`Remove filter ${chip.label}`}>
              {chip.label}<span aria-hidden="true">×</span>
            </button>
          ))}
          {sort !== "newest" && <button type="button" className="filterChip" onClick={() => setSort("newest")} aria-label="Remove sort filter">Sort: {sortLabel(sort)}<span aria-hidden="true">×</span></button>}
          <button type="button" className="clearAllButton" onClick={clearAllFilters}>Clear all filters</button>
        </div>
      )}

      {loading && <p className="stateMessage" role="status">Loading listings...</p>}
      {!loading && error && <p className="stateMessage errorMessage" role="alert">{error}. Start the backend and try again.</p>}
      {!loading && !error && listings.length === 0 && (
        <div className="stateMessage">
          <p>{search || hasActiveFilters ? "No listings match your filters. Try widening your search or clearing some filters." : "No active listings found yet."}</p>
          {hasActiveFilters && <button type="button" className="clearAllButton" onClick={clearAllFilters}>Clear all filters</button>}
        </div>
      )}

      <section className="listingGrid" aria-label="Listings">
        {listings.map((listing) => <ListingCard key={listing._id} listing={listing} />)}
      </section>

      {!loading && !error && totalResults > 0 && (
        <nav className="paginationBar" aria-label="Listing pagination">
          <button type="button" className="outlineButton paginationButton" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))}>← Previous</button>
          <span className="paginationInfo">Page {page} of {totalPages} · {totalResults} listing{totalResults === 1 ? "" : "s"}</span>
          <button type="button" className="outlineButton paginationButton" disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)}>Next →</button>
        </nav>
      )}
    </main>
  );
}
