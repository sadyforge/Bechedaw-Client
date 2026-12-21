export default function SiteFooter() {
  return (
    <footer className="siteFooter">
      <div className="footerMain">
        <div>
          <a className="brand" href="/">Bechedaw<span>.com</span></a>
          <p>Thoughtful commerce for everyday communities.</p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="/about">About us</a>
          <a href="/browse">Browse listings</a>
          <a href="/categories">Categories</a>
          <a href="/contact">Contact</a>
          <a href="/terms">Terms</a>
          <a href="/assistant">AI assistant</a>
          <a href="/register">Start selling</a>
          <a href="/#how-it-works">How it works</a>
        </nav>
      </div>
      <div className="footerDetails">
        <section aria-labelledby="footer-contact-heading">
          <h2 id="footer-contact-heading">Contact details</h2>
          <p>Email: <a href="/contact">Reach us through the contact page</a></p>
          <p>Phone: <span>Not publicly listed</span></p>
          <p>Address: <span>Not publicly listed</span></p>
        </section>
        <section aria-labelledby="footer-social-heading">
          <h2 id="footer-social-heading">Social</h2>
          <p className="footerSocialRow">Project author on GitHub: <a href="https://github.com/sadyforge" rel="noreferrer" target="_blank">sadyforge ↗</a></p>
          <p className="footerSocialRow">Follow Bechedaw on X: <a aria-label="Bechedaw on X (opens in a new tab)" href="https://x.com" rel="noreferrer" target="_blank">
            <svg aria-hidden="true" className="xLogo" viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L1.5 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20Z" /></svg>
          </a></p>
          <p>Instagram: <span>Unavailable</span></p>
          <p>Facebook: <span>Unavailable</span></p>
        </section>
        <section aria-labelledby="footer-newsletter-heading">
          <h2 id="footer-newsletter-heading">Newsletter</h2>
          <p>Newsletter sign-up is not connected yet.</p>
          <form className="newsletterForm">
            <label htmlFor="newsletter-email">Email address</label>
            <div>
              <input autoComplete="email" disabled id="newsletter-email" name="email" placeholder="Unavailable" type="email" />
              <button disabled type="button">Not available</button>
            </div>
          </form>
        </section>
      </div>
      <div className="footerBottom">
        <span>© {new Date().getFullYear()} Bechedaw.com — All rights reserved.</span>
        <span>Find useful things. Give good things a second life.</span>
      </div>
    </footer>
  );
}
