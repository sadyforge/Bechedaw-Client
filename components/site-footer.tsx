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
          <p>Email: <span>Not provided</span></p>
          <p>Phone: <span>Not provided</span></p>
          <p>Address: <span>Not provided</span></p>
        </section>
        <section aria-labelledby="footer-social-heading">
          <h2 id="footer-social-heading">Social</h2>
          <p>Project author on GitHub: <a href="https://github.com/sadyforge" rel="noreferrer" target="_blank">sadyforge ↗</a></p>
          <p>Instagram: <span>Unavailable</span></p>
          <p>Facebook: <span>Unavailable</span></p>
          <p>X: <span>Unavailable</span></p>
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
        <span>Find useful things. Give good things a second life.</span>
        <span>Bechedaw.com</span>
      </div>
    </footer>
  );
}
