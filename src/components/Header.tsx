import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, Menu, X } from "lucide-react";

const links = [
  { to: "/products", label: "Collection", alias: "/frp-planters" },
  { to: "/gallery", label: "Gallery" },
  { to: "/why-choose-us", label: "Our story", alias: "/about" },
  { to: "/about-fiberglass", label: "Materials" },
];

export const Wordmark = () => (
  <span className="wordmark">
    <span className="wordmark-icon" aria-hidden="true"><i /><i /><i /></span>
    <span className="wordmark-name">riverstone<span>.</span><small>Garden Decor</small></span>
  </span>
);

export default function Header() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="site-header" onKeyDown={(event) => {
      if (open && event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div className="site-header-inner">
        <Link to="/" viewTransition onClick={() => setOpen(false)} aria-label="Riverstone Garden Decor home"><Wordmark /></Link>
        <nav id="site-navigation" className={open ? "site-nav is-open" : "site-nav"} aria-label="Main navigation">
          {links.map(({ to, label, alias }) => (
            <NavLink key={to} to={to} viewTransition onClick={() => setOpen(false)}
              className={pathname === alias ? "active" : undefined}
              aria-current={pathname === alias ? "page" : undefined}>{label}</NavLink>
          ))}
          <Link className="nav-mobile-contact" to="/contact" viewTransition onClick={() => setOpen(false)}>Get in touch <ArrowUpRight aria-hidden="true" size={16} /></Link>
        </nav>
        <Link className="studio-button button-outline header-contact" to="/contact" viewTransition>Get in touch <ArrowUpRight aria-hidden="true" size={16} /></Link>
        <button ref={toggle} id="menu-toggle" className="menu-toggle" type="button" aria-expanded={open} aria-controls="site-navigation"
          aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden="true" size={23} /> : <Menu aria-hidden="true" size={23} />}
        </button>
      </div>
    </header>
  );
}
