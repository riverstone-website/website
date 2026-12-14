import { SiteLink as Link, SiteNavLink as NavLink } from "@/content/site";
import { useSite } from "@/content/store";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowUpRight, Menu, X } from "lucide-react";

const links = [
  { to: "/products", key: "products", alias: "/frp-planters" },
  { to: "/gallery", key: "gallery" },
  { to: "/why-choose-us", key: "story", alias: "/about" },
  { to: "/about-fiberglass", key: "materials" },
];

export function Wordmark() {
  const { text, photo } = useSite();
  const logo = photo("brand", "logo");
  const name = text("brand", "name");
  const accent = text("brand", "accent");
  const tagline = text("brand", "tagline");
  return (
    <span className="wordmark">
      {logo.src ? <img className="wordmark-upload" src={logo.src} alt={logo.alt} /> : <span className="wordmark-icon" aria-hidden="true"><i /><i /><i /></span>}
      {(name || tagline || accent) && <span className="wordmark-name">{name}<span>{accent}</span><small>{tagline}</small></span>}
    </span>
  );
}

export default function Header() {
  const { text } = useSite();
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
      <a href="#main-content" className="skip-link">{text("header", "text")}</a>
      <div className="site-header-inner">
        <Link to="/" viewTransition onClick={() => setOpen(false)} aria-label={text("header", "accessibleLabel")}><Wordmark /></Link>
        <nav id="site-navigation" className={open ? "site-nav is-open" : "site-nav"} aria-label={text("header", "accessibleLabel2")}>
          {links.map(({ to, key, alias }) => (
            <NavLink key={to} to={to} viewTransition onClick={() => setOpen(false)}
              className={pathname === alias ? "active" : undefined}
              aria-current={pathname === alias ? "page" : undefined}>{text("header", key)}</NavLink>
          ))}
          <Link className="nav-mobile-contact" to="/contact" viewTransition onClick={() => setOpen(false)}>{text("header", "button") + " "}<ArrowUpRight aria-hidden="true" size={16} /></Link>
        </nav>
        <Link className="studio-button button-outline header-contact" to="/contact" viewTransition>{text("header", "button2") + " "}<ArrowUpRight aria-hidden="true" size={16} /></Link>
        <button ref={toggle} id="menu-toggle" className="menu-toggle" type="button" aria-expanded={open} aria-controls="site-navigation"
          aria-label={text("header", open ? "close" : "open")} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden="true" size={23} /> : <Menu aria-hidden="true" size={23} />}
        </button>
      </div>
    </header>
  );
}
