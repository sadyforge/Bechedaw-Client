import type { Metadata } from "next";
import SiteFooter from "../../components/site-footer";
import SiteNav from "../../components/site-nav";

export const metadata: Metadata = {
  title: "About BecheDaw",
  description: "Learn about BecheDaw, a community-driven buy-and-sell marketplace in Bangladesh."
};

type FeatureIconName = "seller" | "listings" | "payment" | "reviews" | "assistant";

function FeatureIcon({ name }: { name: FeatureIconName }) {
  const paths: Record<FeatureIconName, React.ReactNode> = {
    seller: <><path d="M12 3 19 6v5c0 4.5-2.9 8-7 10-4.1-2-7-5.5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    listings: <><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" /><path d="m4.5 7.8 7.5 4.3 7.5-4.3M12 12v9" /></>,
    payment: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></>,
    reviews: <><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" /></>,
    assistant: <><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1" /><circle cx="12" cy="12" r="4" /></>
  };

  return <svg aria-hidden="true" className="aboutFeatureIcon" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" viewBox="0 0 24 24">{paths[name]}</svg>;
}

function MarketplaceIllustration() {
  return (
    <div className="aboutVisual" role="img" aria-label="Illustration of home goods, a package, and a phone listing in a marketplace">
      <div className="aboutVisualGlow" />
      <div className="aboutProductCard aboutProductCardMain">
        <div className="aboutProductArt aboutProductArtVase" aria-hidden="true">
          <svg fill="none" viewBox="0 0 180 150">
            <path d="M90 17v43M90 40c-25-10-37-4-40 12 18 2 31-2 40-12Zm2-7c18-18 33-16 40-5-12 13-25 16-40 5Z" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
            <path d="M67 70c0-7 5-12 11-12h25c6 0 11 5 11 12v9c0 7 11 13 11 22v13c0 12-15 20-34 20s-34-8-34-20v-13c0-9 10-15 10-22V70Z" fill="currentColor" opacity=".8" />
            <path d="M60 101h60" stroke="#FFFDF9" strokeLinecap="round" strokeOpacity=".7" strokeWidth="3" />
          </svg>
        </div>
        <div className="aboutProductMeta"><span>Home & living</span><strong>Find something useful</strong></div>
      </div>
      <div className="aboutProductCard aboutProductCardSmall">
        <div className="aboutProductArt aboutProductArtBox" aria-hidden="true">
          <svg fill="none" viewBox="0 0 110 86">
            <path d="m18 27 37-18 37 18v39L55 84 18 66V27Z" fill="currentColor" opacity=".82" />
            <path d="m18 27 37 19 37-19M55 46v38M43 15l37 19" stroke="#FFFDF9" strokeLinecap="round" strokeLinejoin="round" strokeOpacity=".85" strokeWidth="3" />
          </svg>
        </div>
        <div className="aboutProductMeta"><span>Give good things</span><strong>a new home</strong></div>
      </div>
      <div className="aboutVisualTag"><span aria-hidden="true">✦</span> Buy · Sell · Reuse</div>
    </div>
  );
}

const trustFeatures: Array<{ icon: FeatureIconName; title: string; description: string }> = [
  {
    icon: "seller",
    title: "Verified Sellers",
    description: "Seller applications are reviewed before seller privileges are approved."
  },
  {
    icon: "listings",
    title: "Moderated Listings",
    description: "Listings are checked before they become available to buyers."
  },
  {
    icon: "payment",
    title: "Secure Payments",
    description: "Checkout uses Stripe Checkout, and the server verifies the final price before payment."
  },
  {
    icon: "reviews",
    title: "Community Reviews",
    description: "After a paid order is delivered, buyers can share feedback about the product."
  },
  {
    icon: "assistant",
    title: "AI Shopping Assistant",
    description: "Ask for shopping help or get suggestions grounded in active marketplace listings."
  }
];

const steps = [
  {
    number: "01",
    title: "Create an account",
    description: "Join BecheDaw as a buyer, or choose the seller option to apply to sell."
  },
  {
    number: "02",
    title: "Browse or publish a listing",
    description: "Explore available products, or submit a listing to be reviewed."
  },
  {
    number: "03",
    title: "Complete a secure transaction",
    description: "Use Stripe Checkout to complete payment for your purchase."
  },
  {
    number: "04",
    title: "Receive and review",
    description: "Once your paid order is delivered, share your product feedback with the community."
  }
];

export default function AboutPage() {
  return (
    <main className="shell aboutPage">
      <SiteNav />

      <section className="aboutHero" aria-labelledby="about-title">
        <div className="aboutHeroCopy">
          <p className="eyebrow">A marketplace for everyday discoveries</p>
          <h1 id="about-title">About BecheDaw</h1>
          <p className="aboutHeroLead">
            BecheDaw is a community-driven buy-and-sell marketplace in Bangladesh, bringing people together to discover and offer new and pre-owned products.
          </p>
          <div className="aboutHeroActions">
            <a className="button" href="/browse">Explore Listings <span aria-hidden="true">↗</span></a>
            <a className="outlineButton" href="/register">Start Selling <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <MarketplaceIllustration />
      </section>

      <div className="aboutContent">
        <section className="aboutStory" aria-labelledby="story-title">
          <div className="aboutSectionIntro">
            <p className="eyebrow">Our Story</p>
            <h2 id="story-title">Good things should be easier to find—and pass along.</h2>
          </div>
          <div className="aboutStoryCopy">
            <p>
              Finding the right product or reaching the right buyer can take more effort than it should. BecheDaw brings browsing and listing together in one community marketplace, helping make it easier for people across Bangladesh to buy and sell both new and used products.
            </p>
            <p>
              Whether you are looking for something useful or ready to offer an item to someone else, BecheDaw gives buyers and sellers a shared place to connect, complete a transaction, and exchange feedback.
            </p>
          </div>
        </section>

        <section className="aboutPurposeGrid" aria-label="Our mission and vision">
          <article className="aboutPurposeCard aboutMissionCard">
            <span className="aboutPurposeMark" aria-hidden="true">01</span>
            <p className="eyebrow">Our Mission</p>
            <h2>Make online buying and selling simple, accessible, and trustworthy.</h2>
          </article>
          <article className="aboutPurposeCard aboutVisionCard">
            <span className="aboutPurposeMark" aria-hidden="true">02</span>
            <p className="eyebrow">Our Vision</p>
            <h2>Build a trusted community marketplace for everyone in Bangladesh.</h2>
          </article>
        </section>

        <section className="aboutTrustSection" aria-labelledby="trust-title">
          <div className="aboutSectionHeading">
            <div>
              <p className="eyebrow">A marketplace with care</p>
              <h2 id="trust-title">Why Choose BecheDaw</h2>
            </div>
            <p>Practical tools and review steps help bring buyers and sellers together.</p>
          </div>
          <div className="aboutTrustGrid">
            {trustFeatures.map((feature) => (
              <article className="aboutTrustCard" key={feature.title}>
                <span className="aboutTrustIcon"><FeatureIcon name={feature.icon} /></span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="aboutStepsSection" aria-labelledby="steps-title">
          <div className="aboutSectionHeading">
            <div>
              <p className="eyebrow">From discovery to feedback</p>
              <h2 id="steps-title">How BecheDaw Works</h2>
            </div>
          </div>
          <div className="aboutStepsGrid">
            {steps.map((step) => (
              <article className="aboutStepCard" key={step.number}>
                <span className="aboutStepNumber">{step.number}</span>
                <div className="aboutStepConnector" aria-hidden="true" />
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="aboutClosingCta" aria-labelledby="closing-title">
          <div>
            <p className="eyebrow">Find your next good thing</p>
            <h2 id="closing-title">A little more room for good finds.</h2>
            <p>Explore what is listed, or join the marketplace as a seller.</p>
          </div>
          <div className="aboutHeroActions">
            <a className="button" href="/browse">Explore Listings <span aria-hidden="true">↗</span></a>
            <a className="outlineButton" href="/register">Start Selling <span aria-hidden="true">↗</span></a>
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
