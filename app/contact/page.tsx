"use client";

import { useState, type FormEvent } from "react";
import SiteFooter from "../../components/site-footer";
import SiteNav from "../../components/site-nav";

export default function ContactPage() {
  const [notice, setNotice] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("No message was sent because this form is not connected to a submission service.");
  }

  return (
    <main className="shell">
      <SiteNav />
      <section className="pageIntro" aria-labelledby="contact-title">
        <p className="eyebrow">We’re here to help</p>
        <h1 id="contact-title">Contact Bechedaw</h1>
        <p>Contact details have not been provided, and this message form is not connected to a submission service.</p>
      </section>
      <section aria-labelledby="contact-form-heading" className="contactPanel">
        <div>
          <p className="eyebrow">Message form</p>
          <h2 id="contact-form-heading">Send us a message</h2>
          <p className="notConnectedNotice" role="status">This form is a UI-only placeholder. Messages cannot currently be sent.</p>
          <p>All fields are required; enter a valid email address and a message of at least 10 characters.</p>
        </div>
        <form className="contactForm" onSubmit={handleSubmit}>
          <label htmlFor="contact-name">Name</label>
          <input autoComplete="name" id="contact-name" name="name" required type="text" />
          <label htmlFor="contact-email">Email</label>
          <input autoComplete="email" id="contact-email" name="email" required type="email" />
          <label htmlFor="contact-subject">Subject</label>
          <input id="contact-subject" maxLength={120} name="subject" required type="text" />
          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" maxLength={3000} minLength={10} name="message" required rows={6} />
          <button className="button" type="submit">Send message</button>
          {notice && <p className="notConnectedNotice" role="alert">{notice}</p>}
        </form>
      </section>
      <SiteFooter />
    </main>
  );
}
