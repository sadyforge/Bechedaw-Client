import SiteFooter from "../../components/site-footer";
import SiteNav from "../../components/site-nav";

const termsSections = [
  {
    title: "1. Marketplace and account responsibilities",
    paragraphs: [
      "BecheDaw provides tools for people to discover listings, apply to sell, place orders, and share product feedback. Keep your account details accurate, protect your sign-in credentials, and use only accounts you are authorized to control.",
      "Do not impersonate another person, misuse another account, or attempt to bypass access controls. Seller tools are available only after seller approval; a pending application does not grant seller privileges."
    ]
  },
  {
    title: "2. Buyer responsibilities",
    paragraphs: [
      "Review the listing description, condition, images, price, and delivery information before placing an order. Provide complete and accurate checkout and shipping details, and contact support through an available channel if an order issue arises.",
      "Do not place orders using another person's payment details without permission or attempt to manipulate reviews, reservations, or order status."
    ]
  },
  {
    title: "3. Seller responsibilities",
    paragraphs: [
      "Apply for seller access and wait for approval before using seller-only tools. Provide accurate business and account information and keep it current.",
      "Describe each item honestly, use images that represent the item, set a correct price and condition, and fulfill confirmed paid orders using the order tools. Listing submission does not guarantee publication; listings may be reviewed before they become available."
    ]
  },
  {
    title: "4. Listings and prohibited activities",
    paragraphs: [
      "Listings should be lawful, truthful, and relevant to the item offered. Do not list stolen, counterfeit, illegal, unsafe, or otherwise restricted goods, or use misleading descriptions or images.",
      "Do not use BecheDaw to defraud, harass, threaten, spam, distribute malicious content, evade moderation, or move a transaction off-platform to avoid marketplace safeguards. These examples are proposed marketplace rules and require final policy review."
    ]
  },
  {
    title: "5. Orders and payments",
    paragraphs: [
      "Orders are created through the marketplace checkout flow. The current checkout uses Stripe Checkout, and the backend verifies payment status before marking an order paid. An order or payment status shown in the account is the status recorded by the service.",
      "Do not treat an order as paid based only on a screenshot, email, or message. Keep order communications and fulfillment accurate, and do not attempt to alter order or payment records."
    ]
  },
  {
    title: "6. Refund requests",
    paragraphs: [
      "The current product includes a flow for requesting a refund and an administrative review/processing flow. No published refund eligibility rules, response times, or outcome guarantees were found in the project.",
      "This section is incomplete until BecheDaw's refund eligibility, evidence requirements, timing, and escalation process are set and reviewed. Do not rely on this draft as a promise that a refund will be approved."
    ]
  },
  {
    title: "7. Reviews and marketplace conduct",
    paragraphs: [
      "Reviews should reflect a genuine order experience and be respectful and relevant. Do not post fabricated reviews, personal information, threats, or content intended to manipulate marketplace trust."
    ]
  }
];

export default function TermsPage() {
  return (
    <main className="shell termsPage">
      <SiteNav />
      <header className="termsIntro">
        <p className="eyebrow">Marketplace guidelines · Draft</p>
        <h1>Terms and Conditions</h1>
        <p>These draft guidelines describe intended marketplace use based on the current BecheDaw product flows.</p>
      </header>
      <aside className="termsReviewNotice" aria-label="Important draft notice">
        <strong>Draft — not legally reviewed</strong>
        <p>This content is informational and is not legal advice or a finalized agreement. Refund rules and other policy details need owner and legal review before publication as binding terms.</p>
      </aside>
      <div className="termsSections">
        {termsSections.map((section) => (
          <section aria-labelledby={`terms-${section.title.slice(0, 1)}`} className="termsSection" key={section.title}>
            <h2 id={`terms-${section.title.slice(0, 1)}`}>{section.title}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
      </div>
      <SiteFooter />
    </main>
  );
}
