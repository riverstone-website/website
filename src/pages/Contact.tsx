import { useSite } from "@/content/store";
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

export default function Contact() {
  const { text, visible } = useSite();
  const email = text("brand", "email");
  const phone = text("brand", "phone");
  const whatsapp = text("brand", "whatsapp").replace(/\D/g, "");
  const mailto = "mailto:" + encodeURIComponent(email).replace("%40", "@");
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title={text("contact", "seoTitle")}
        description={text("contact", "seoDescription")}
        canonicalUrl="https://www.riverstonegardendecor.com/contact" />
      <PageIntro label={text("contact", "pageLabel")} title={<>{text("contact", "text") + " "}<em>{text("contact", "accent")}</em></>}
        description={text("contact", "pageDescription")} />
      <div className="contact-grid">
        {visible("contact.details") && (<div className="contact-details">
          <a href={"tel:" + phone.replace(/[^\d+]/g, "")}><Phone size={22} aria-hidden="true" /><span><strong>{text("contact.details", "label")}</strong>{phone}</span><ArrowUpRight size={18} aria-hidden="true" /></a>
          <a href={mailto}><Mail size={22} aria-hidden="true" /><span><strong>{text("contact.details", "label2")}</strong>{email}</span><ArrowUpRight size={18} aria-hidden="true" /></a>
          <a href={"https://wa.me/" + whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={22} aria-hidden="true" /><span><strong>{text("contact.details", "label3")}</strong>{text("contact.details", "text2")}</span><ArrowUpRight size={18} aria-hidden="true" /></a>
          <div><MapPin size={22} aria-hidden="true" /><span><strong>{text("contact.details", "label4")}</strong>{text("contact.details", "text3")}</span></div>
        </div>)}
        {visible("contact.form") && (<form className="contact-form" onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const subject = encodeURIComponent(`${text("contact.form", "subject")} ${fields.get("name")}`);
          const body = encodeURIComponent(`${text("contact.form", "mailName")}: ${fields.get("name")}\n${text("contact.form", "mailEmail")}: ${fields.get("email")}\n${text("contact.form", "mailPhone")}: ${fields.get("phone") || "—"}\n\n${fields.get("message")}`);
          window.location.href = `${mailto}?subject=${subject}&body=${body}`;
        }}>
          <h2>{text("contact.form", "heading")}</h2>
          <label>{text("contact.form", "label")}<input name="name" autoComplete="name" required /></label>
          <label>{text("contact.form", "label2")}<input name="email" type="email" autoComplete="email" required /></label>
          <label>{text("contact.form", "label3") + " "}<span>{text("contact.form", "text")}</span><input name="phone" type="tel" autoComplete="tel" /></label>
          <label>{text("contact.form", "label4")}<textarea name="message" rows={4} required /></label>
          <button type="submit" className="studio-button button-lime">{text("contact.form", "button") + " "}<ArrowUpRight size={18} aria-hidden="true" /></button>
          <p>{text("contact.form", "paragraph")}</p>
        </form>)}
      </div>
    </main>
  );
}
