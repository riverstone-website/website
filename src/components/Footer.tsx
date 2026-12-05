import { ArrowUpRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Wordmark } from "./Header";

const footerLinks = [
  ["/products", "Collection"],
  ["/gallery", "Gallery"],
  ["/why-choose-us", "Our story"],
  ["/about-fiberglass", "Materials"],
  ["/faqs", "FAQs"],
  ["/contact", "Contact"],
];

export default function Footer() {
  const { pathname } = useLocation();

  return (
    <footer className="site-footer">
      <div className="studio-wrap">
        {pathname !== "/contact" && (
          <div className="footer-callout">
            <div>
              <p className="eyebrow"><span /> Start a project</p>
              <h2>Let’s grow <em>something.</em></h2>
            </div>
            <Link className="studio-button button-lime" to="/contact" viewTransition>Talk to Riverstone <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        )}
        <div className="footer-grid">
          <div>
            <Link to="/" viewTransition aria-label="Riverstone Garden Decor home"><Wordmark /></Link>
            <p>Fiberglass planters designed<br />and made in Bengaluru, India.</p>
          </div>
          <nav aria-label="Footer navigation">
            {footerLinks.map(([to, label]) => <Link key={to} to={to} viewTransition>{label}</Link>)}
          </nav>
          <address>
            <a href="tel:+918088281908">+91 80882 81908</a>
            <a href="mailto:sourav@riverstonegardendecor.com">sourav@riverstonegardendecor.com</a>
            <span>169/6, Hennur Bagalur Main Road<br />Kannur Village, Bengaluru 560077</span>
          </address>
        </div>
        <div className="footer-legal">
          <span>© {new Date().getFullYear()} Riverstone Garden Decor · GST 29CEJPV0940K1ZX</span>
          <div><Link viewTransition to="/privacy">Privacy</Link><Link viewTransition to="/terms">Terms</Link></div>
        </div>
      </div>
    </footer>
  );
}
