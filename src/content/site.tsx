import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, type LinkProps, type NavLinkProps, type To } from "react-router-dom";
import { initialContent, pageIds, SiteContext, useSite, type Content } from "./store";

export function SiteProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(() => {
    const bootstrap = document.getElementById("riverstone-content")?.textContent;
    if (!bootstrap) return initialContent;
    try { return JSON.parse(bootstrap) ?? initialContent; }
    catch { return initialContent; }
  });
  useEffect(() => {
    const controller = new AbortController();
    const load = () => fetch("/api/site/content", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (response.ok && response.headers.get("content-type")?.includes("application/json")) {
          setContent(await response.json());
        }
      }).catch(() => {});
    void load();
    const refresh = () => { if (!document.hidden) void load(); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return <SiteContext.Provider value={content}>{children}</SiteContext.Provider>;
}

function useLinkVisibility(to: To) {
  const { visible, categories } = useSite();
  const { pathname } = useLocation();
  const target = typeof to === "string" ? new URL(to, window.location.origin + pathname) : to;
  const path = (target.pathname || pathname).replace(/\/+$/, "") || "/";
  const page = pageIds[path];
  const shape = new URLSearchParams(target.search).get("shape");
  if (page && !visible(page)) return false;
  if (target.hash === "#collection" && !visible("home.collection")) return false;
  if (target.hash === "#form-studio" && !visible("home.viewer")) return false;
  return !shape || !categories.find(category => category.key === shape)?.hidden;
}

export function SiteLink(props: LinkProps) {
  return useLinkVisibility(props.to) ? <Link {...props} /> : null;
}

export function SiteNavLink(props: NavLinkProps) {
  return useLinkVisibility(props.to) ? <NavLink {...props} /> : null;
}
