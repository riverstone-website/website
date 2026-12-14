import { SiteLink as Link } from "@/content/site";
import { useSite } from "@/content/store";
import { ArrowUpRight } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Wordmark } from "./Header";

const footerLinks = [
  ["/products", "products"],
  ["/gallery", "gallery"],
  ["/why-choose-us", "story"],
  ["/about-fiberglass", "materials"],
  ["/faqs", "faq"],
  ["/contact", "contact"],
];

export default function Footer() {
  const { text, visible } = useSite();
  const { pathname } = useLocation();
  const phone = text("brand", "phone");
  const email = text("brand", "email");

  return (
    <footer className="site-footer">
      <div className="studio-wrap">
        {pathname !== "/contact" && visible("footer.callout") && visible("contact") && (
          <div className="footer-callout">
            <div>
              <p className="eyebrow"><span />{" " + text("footer.callout", "paragraph")}</p>
              <h2>{text("footer.callout", "heading") + " "}<em>{text("footer.callout", "accent")}</em></h2>
            </div>
            <Link className="studio-button button-lime" to="/contact" viewTransition>{text("footer.callout", "button") + " "}<ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        )}
        {visible("footer.details") && (<div className="footer-grid">
          <div>
            <Link to="/" viewTransition aria-label={text("footer.details", "accessibleLabel")}><Wordmark /></Link>
            <p>{text("footer.details", "paragraph")}<br />{text("footer.details", "paragraph2")}</p>
          </div>
          <nav aria-label={text("footer.details", "accessibleLabel2")}>
            {footerLinks.map(([to, key]) => <Link key={to} to={to} viewTransition>{text("footer.details", key)}</Link>)}
          </nav>
          <address>
            <a href={"tel:" + phone.replace(/[^\d+]/g, "")}>{phone}</a>
            <a href={"mailto:" + encodeURIComponent(email).replace("%40", "@")}>{email}</a>
            <span>{text("footer.details", "text3")}<br />{text("footer.details", "text4")}</span>
          </address>
        </div>)}
        {visible("footer.legal") && (<div className="footer-legal">
          <span>{text("footer.legal", "copyright")} {new Date().getFullYear()}{" " + text("footer.legal", "text")}</span>
          <div><Link viewTransition to="/privacy">{text("footer.legal", "button")}</Link><Link viewTransition to="/terms">{text("footer.legal", "button2")}</Link></div>
        </div>)}
      </div>
    </footer>
  );
}
