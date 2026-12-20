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
          <a href="/assistant">AI assistant</a>
          <a href="/register">Start selling</a>
          <a href="/#how-it-works">How it works</a>
        </nav>
      </div>
      <div className="footerBottom">
        <span>Find useful things. Give good things a second life.</span>
        <span>Bechedaw.com</span>
      </div>
    </footer>
  );
}
