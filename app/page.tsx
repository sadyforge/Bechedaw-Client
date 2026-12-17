export default function HomePage() {
  return (
    <main className="shell">
      <nav className="nav">
        <span className="brand">Bechedaw<span>.com</span></span>
        <div className="navLinks">
          <a href="#browse">Browse Listings</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About us</a>
        </div>
        <div className="navActions">
          <a className="textButton" href="#login">Log in</a>
          <a className="button" href="#register">Start selling</a>
        </div>
      </nav>

      <section className="hero">
        <p className="eyebrow">A better way to give good things a second life</p>
        <h1>Find useful things. Sell what you no longer need.</h1>
        <p className="heroCopy">
          Bechedaw connects communities through verified sellers, honest listings, and secure checkout.
        </p>
        <div className="heroActions">
          <a className="button" href="#browse">Explore listings</a>
          <a className="outlineButton" href="#register">Start selling</a>
        </div>
      </section>

      <section className="featureGrid" id="how-it-works">
        <article><span>01</span><h2>Create your account</h2><p>Join as a buyer or begin your seller application.</p></article>
        <article><span>02</span><h2>Discover or list</h2><p>Browse real listings or submit your own for moderation.</p></article>
        <article><span>03</span><h2>Pay securely</h2><p>Complete a protected Stripe Checkout payment.</p></article>
      </section>

      <footer id="about">Bechedaw.com — thoughtful commerce for everyday communities.</footer>
    </main>
  );
}

