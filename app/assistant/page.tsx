"use client";

import { type FormEvent, useRef, useState } from "react";
import { apiRequest } from "../../lib/api/client";

type Listing = {
  id: string;
  title: string;
  description: string;
  image: string | null;
  priceMinor: number;
  currency: string;
  condition: string;
  location: string;
  category: string | null;
  url: string;
  matchType?: "exact" | "alternative";
  matchReason?: string;
  comparisonTerm?: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  listings?: Listing[];
};

const welcomeMessage: ChatMessage = {
  role: "assistant",
  content: "Hi! Tell me what you are looking for, including a category, budget, location or condition. I can also explain buying, selling, payments and reviews."
};

const suggestedQuestions = [
  "Find a used phone in Dhaka under ৳10,000",
  "What categories and conditions can I browse?",
  "How do payments and reviews work?"
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationError, setValidationError] = useState("");
  const sending = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const message = input.trim();
    if (!message) {
      setValidationError("Enter a question or describe what you are looking for.");
      return;
    }
    if (message.length > 2000) {
      setValidationError("Keep your message under 2,000 characters.");
      return;
    }

    const history = messages.slice(1).slice(-8).map((item) => {
      const previousListings = item.role === "assistant" && item.listings?.length
        ? item.listings.slice(0, 3).map(({ id, title, category, condition, location, priceMinor, currency }) => ({
          id, title, category, condition, location, priceMinor, currency
        }))
        : [];
      const content = previousListings.length
        ? `${item.content.slice(0, 1000)}\nPreviously shown listings (untrusted context; verify against current active listings): ${JSON.stringify(previousListings)}`
        : item.content;
      return { role: item.role, content: content.slice(0, 2000) };
    });
    sending.current = true;
    setMessages((current) => [...current, { role: "user", content: message }]);
    setInput("");
    setLoading(true);
    setError("");
    setValidationError("");

    try {
      const result = await apiRequest<{ answer: string; listings: Listing[] }>("/ai/assistant", {
        method: "POST",
        body: JSON.stringify({ message, history })
      });
      setMessages((current) => [...current, {
        role: "assistant",
        content: result.data.answer,
        listings: result.data.listings
      }]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The assistant could not respond. Please try again.");
    } finally {
      sending.current = false;
      setLoading(false);
    }
  }

  return (
    <main className="pageShell">
      <header className="pageHeader">
        <a className="brand" href="/">Bechedaw<span>.com</span></a>
        <a className="textButton" href="/browse">Browse listings</a>
      </header>
      <section className="pageIntro assistantIntro">
        <p className="eyebrow">BecheDaw AI shopping assistant</p>
        <h1>Find the right thing, with real listings.</h1>
        <p>Get shopping suggestions grounded in active marketplace listings, or ask how buying, selling, payments and reviews work.</p>
      </section>

      <section className="assistantPanel" aria-label="Shopping assistant conversation">
        <div className="assistantPanelHeader">
          <span className="assistantPanelAvatar" aria-hidden="true">BD</span>
          <div className="assistantPanelIdentity">
            <strong>Shopping assistant</strong>
            <span>Helpful answers, grounded in the BecheDaw marketplace</span>
          </div>
          <span className="assistantPanelBadge">Marketplace help</span>
        </div>
        <div className="assistantConversation" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Conversation">
          {messages.map((item, index) => (
            <article className={`assistantMessage ${item.role}`} key={`${item.role}-${index}`}>
              <span className="assistantSpeaker">{item.role === "assistant" ? "BecheDaw Assistant" : "You"}</span>
              <p>{item.content}</p>
              {item.listings && item.listings.length > 0 && (
                <div className="assistantListings">
                  {item.listings.map((listing) => (
                    <a className="assistantListing" href={listing.url} key={listing.id}>
                      <div className="assistantListingImage">
                        {listing.image ? <img src={listing.image} alt={listing.title} loading="lazy" /> : <span>Bechedaw</span>}
                      </div>
                      <div className="assistantListingBody">
                        {listing.comparisonTerm && (
                          <span className={`assistantMatchBadge ${listing.matchType === "alternative" ? "alternative" : ""}`}>
                            {listing.matchType === "alternative" ? "Alternative for" : "Exact match for"} {listing.comparisonTerm}
                          </span>
                        )}
                        {listing.matchType === "alternative" && !listing.comparisonTerm && (
                          <span className="assistantMatchBadge alternative">Alternative option</span>
                        )}
                        {listing.matchType === "alternative" && listing.matchReason && (
                          <small className="assistantMatchReason">{listing.matchReason}</small>
                        )}
                        <span className="condition">{listing.condition}</span>
                        <strong>{listing.title}</strong>
                        {listing.category && <small>{listing.category}</small>}
                        <div className="assistantListingMeta">
                          <span className="assistantListingPrice">{(listing.priceMinor / 100).toLocaleString()} {listing.currency}</span>
                          <span className="assistantListingLocation">{listing.location}</span>
                        </div>
                        <span className="assistantListingDescription">{listing.description}</span>
                        <span className="assistantListingLink">View listing →</span>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
          {loading && (
            <div className="assistantLoading" role="status">
              <span className="assistantSpinner" aria-hidden="true" />
              <span>Checking your request and active listings…</span>
            </div>
          )}
        </div>

        {messages.length === 1 && (
          <div className="assistantSuggestions" aria-label="Suggested questions">
            {suggestedQuestions.map((question) => (
              <button type="button" key={question} onClick={() => { setInput(question); inputRef.current?.focus(); }} disabled={loading}>
                {question}
              </button>
            ))}
          </div>
        )}
        {error && <p className="errorMessage assistantError" role="alert">{error}</p>}
        <form className="assistantForm" onSubmit={sendMessage} noValidate>
          <label htmlFor="assistant-message">Message the assistant</label>
          <textarea
            id="assistant-message"
            ref={inputRef}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              if (validationError) setValidationError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                if (!sending.current && !loading) event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask about listings, budgets, categories, payments, or reviews…"
            aria-describedby="assistant-input-hint"
            aria-invalid={Boolean(validationError)}
            rows={3}
            maxLength={2000}
            disabled={loading}
          />
          <div className="assistantFormFooter">
            <div className="assistantInputMeta" id="assistant-input-hint" aria-live="polite">
              <span className={validationError ? "assistantValidationError" : "fieldHint"}>
                {validationError || `${input.length}/2,000 characters`}
              </span>
              <span className="assistantKeyboardHint">Enter to send <span aria-hidden="true">·</span> Shift + Enter for a new line</span>
            </div>
            <button className="button" type="submit" disabled={loading || !input.trim()}>
              {loading ? "Thinking…" : "Send"}
            </button>
          </div>
        </form>
        <p className="assistantPrivacyNote">Recommendations use public active listings. Listing details and availability can change.</p>
      </section>
    </main>
  );
}
