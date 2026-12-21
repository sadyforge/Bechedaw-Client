"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api/client";

type TransactionStatus = "pending" | "paid" | "failed" | "refunded";
type TransactionProvider = "stripe";
type Transaction = {
  transactionId: string | null;
  orderNumber: string | null;
  buyer: { name: string | null; email: string | null } | null;
  seller: { name: string | null; email: string | null; businessName: string | null } | null;
  amountMinor: number;
  currency: string;
  provider: TransactionProvider;
  status: TransactionStatus;
  createdAt: string;
};
type TransactionPage = { transactions: Transaction[]; total: number; page: number; limit: number; totalPages: number };
type Filters = {
  status: string;
  provider: string;
  fromDate: string;
  toDate: string;
  orderNumber: string;
  buyerEmail: string;
  page: number;
};

const transactionStatuses: TransactionStatus[] = ["pending", "paid", "failed", "refunded"];
const transactionProviders: TransactionProvider[] = ["stripe"];

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function statusTone(status: string) {
  if (status === "paid") return "success";
  if (status === "pending") return "pending";
  if (status === "failed" || status === "refunded") return "attention";
  return "neutral";
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function formatAmount(amountMinor: number, currency: string) {
  return `${currency} ${(amountMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function AdminTransactionsPanel() {
  const [filters, setFilters] = useState<Filters>({
    status: "",
    provider: "",
    fromDate: "",
    toDate: "",
    orderNumber: "",
    buyerEmail: "",
    page: 1
  });
  const [result, setResult] = useState<TransactionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(filters.page), limit: "20" });
    if (filters.status) params.set("status", filters.status);
    if (filters.provider) params.set("provider", filters.provider);
    if (filters.fromDate) params.set("fromDate", filters.fromDate);
    if (filters.toDate) params.set("toDate", filters.toDate);
    if (filters.orderNumber.trim()) params.set("orderNumber", filters.orderNumber.trim());
    if (filters.buyerEmail.trim()) params.set("buyerEmail", filters.buyerEmail.trim());

    setLoading(true);
    setError("");
    apiRequest<TransactionPage>(`/admin/transactions?${params.toString()}`, { auth: "required", signal: controller.signal })
      .then((response) => setResult(response.data))
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load transactions");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters]);

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }

  const transactions = result?.transactions ?? [];
  const totalPages = Math.max(1, result?.totalPages ?? 1);

  return (
    <section className="adminManagement adminTransactionsPanel">
      <div className="adminPanelHeading">
        <div><p className="eyebrow">Payment monitoring</p><h2>Transactions</h2><p>Review payment records and their related buyer and seller details.</p></div>
        <span className="adminLiveBadge">{result?.total ?? 0} transactions</span>
      </div>
      <div className="adminOrdersToolbar adminTransactionsToolbar">
        <label className="adminOrderFilter">
          <span>Status</span>
          <select aria-label="Filter by transaction status" value={filters.status} onChange={(event) => updateFilter("status", event.target.value)}>
            <option value="">All statuses</option>
            {transactionStatuses.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
          </select>
        </label>
        <label className="adminOrderFilter">
          <span>Provider</span>
          <select aria-label="Filter by payment provider" value={filters.provider} onChange={(event) => updateFilter("provider", event.target.value)}>
            <option value="">All providers</option>
            {transactionProviders.map((provider) => <option key={provider} value={provider}>{provider}</option>)}
          </select>
        </label>
        <label className="adminDateFilter"><span>From</span><input aria-label="From date" type="date" value={filters.fromDate} max={filters.toDate || undefined} onChange={(event) => updateFilter("fromDate", event.target.value)} /></label>
        <label className="adminDateFilter"><span>To</span><input aria-label="To date" type="date" value={filters.toDate} min={filters.fromDate || undefined} onChange={(event) => updateFilter("toDate", event.target.value)} /></label>
        <label className="adminOrderSearch">
          <span>Order number</span>
          <input aria-label="Filter by order number" maxLength={100} value={filters.orderNumber} onChange={(event) => updateFilter("orderNumber", event.target.value)} placeholder="Search order number" />
        </label>
        <label className="adminOrderSearch">
          <span>Buyer email</span>
          <input aria-label="Filter by buyer email" type="email" maxLength={254} value={filters.buyerEmail} onChange={(event) => updateFilter("buyerEmail", event.target.value)} placeholder="buyer@example.com" />
        </label>
      </div>
      {error && <p className="errorMessage" role="alert">{error}</p>}
      <div className="adminOrdersTableWrap">
        <div className="adminOrdersTable adminTransactionsTable" role="table" aria-label="Admin transactions">
          <div className="adminOrdersRow adminOrdersHead adminTransactionsRow" role="row">
            {["Transaction ID", "Order number", "Buyer", "Seller", "Amount", "Provider", "Status", "Created"].map((heading) => <span role="columnheader" key={heading}>{heading}</span>)}
          </div>
          {loading && <div className="adminEmpty"><strong>Loading transactions...</strong></div>}
          {!loading && !error && transactions.length === 0 && <div className="adminEmpty"><strong>No transactions found</strong><p>Try changing the filters.</p></div>}
          {!loading && !error && transactions.map((transaction, index) => (
            <div className="adminOrdersRow adminTransactionsRow" role="row" key={`${transaction.transactionId ?? transaction.orderNumber ?? "transaction"}-${index}`}>
              <span role="cell" data-label="Transaction ID"><strong>{transaction.transactionId ?? "—"}</strong></span>
              <span role="cell" data-label="Order number">{transaction.orderNumber ?? "—"}</span>
              <span role="cell" data-label="Buyer">{transaction.buyer?.name ?? "Unknown buyer"}{transaction.buyer?.email && <small>{transaction.buyer.email}</small>}</span>
              <span role="cell" data-label="Seller">{transaction.seller?.businessName || transaction.seller?.name || "Unknown seller"}{transaction.seller?.email && <small>{transaction.seller.email}</small>}</span>
              <span role="cell" data-label="Amount" className="adminOrderAmount">{formatAmount(transaction.amountMinor, transaction.currency)}</span>
              <span role="cell" data-label="Provider">{transaction.provider}</span>
              <span role="cell" data-label="Status"><span className={`adminOrderStatusBadge ${statusTone(transaction.status)}`}>{formatStatus(transaction.status)}</span></span>
              <span role="cell" data-label="Created">{formatDate(transaction.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
      {!loading && !error && result && (
        <div className="adminOrdersPagination">
          <span>Showing {result.total === 0 ? 0 : (result.page - 1) * result.limit + 1}–{Math.min(result.page * result.limit, result.total)} of {result.total}</span>
          <div>
            <button className="outlineButton" type="button" disabled={filters.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}>Previous</button>
            <span>Page {result.page} of {totalPages}</span>
            <button className="outlineButton" type="button" disabled={filters.page >= totalPages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}>Next</button>
          </div>
        </div>
      )}
    </section>
  );
}
