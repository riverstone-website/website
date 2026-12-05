import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

const email = "sourav@riverstonegardendecor.com";

export default function Contact() {
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title="Contact Riverstone Garden Decor Bengaluru | +91 80882 81908"
        description="Talk to Riverstone Garden Decor about a fiberglass planter project, or visit our showroom in Bengaluru."
        canonicalUrl="https://www.riverstonegardendecor.com/contact" />
      <PageIntro label="Contact" title={<>Let’s talk <em>planters.</em></>}
        description="Tell us what you’re growing and where it’s going. We’ll help you find a shape, size and finish for your space." />
      <div className="contact-grid">
        <div className="contact-details">
          <a href="tel:+918088281908"><Phone size={22} aria-hidden="true" /><span><strong>Call us</strong>+91 80882 81908</span><ArrowUpRight size={18} aria-hidden="true" /></a>
          <a href={`mailto:${email}`}><Mail size={22} aria-hidden="true" /><span><strong>Email us</strong>{email}</span><ArrowUpRight size={18} aria-hidden="true" /></a>
          <a href="https://wa.me/918088281908" target="_blank" rel="noreferrer"><MessageCircle size={22} aria-hidden="true" /><span><strong>WhatsApp</strong>Chat with Riverstone</span><ArrowUpRight size={18} aria-hidden="true" /></a>
          <div><MapPin size={22} aria-hidden="true" /><span><strong>Visit the showroom</strong>169/6, near HP Petrol Pump, Hennur Bagalur Main Road, Bidarahalli Hobli, Kannur Village, Bengaluru 560077, Karnataka</span></div>
        </div>
        <form className="contact-form" onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const subject = encodeURIComponent(`Riverstone project enquiry from ${fields.get("name")}`);
          const body = encodeURIComponent(`Name: ${fields.get("name")}\nEmail: ${fields.get("email")}\nPhone: ${fields.get("phone") || "—"}\n\n${fields.get("message")}`);
          window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
        }}>
          <h2>Project enquiry</h2>
          <label>Your name<input name="name" autoComplete="name" required /></label>
          <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
          <label>Phone <span>(optional)</span><input name="phone" type="tel" autoComplete="tel" /></label>
          <label>Tell us about your project<textarea name="message" rows={4} required /></label>
          <button type="submit" className="studio-button button-lime">Compose email <ArrowUpRight size={18} aria-hidden="true" /></button>
          <p>Opens a prefilled message in your email app.</p>
        </form>
      </div>
    </main>
  );
}
