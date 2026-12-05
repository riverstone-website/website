import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const scrollPositions = new Map<string, number>();

export default function ScrollToTop() {
  const { key, pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const lastRoute = useRef<string>();

  useLayoutEffect(() => {
    const original = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = original; };
  }, []);

  useLayoutEffect(() => {
    const onScroll = () => scrollPositions.set(key, window.scrollY);
    const previous = navigationType === "POP" ? scrollPositions.get(key) : undefined;
    const target = hash && document.getElementById(hash.slice(1));
    const route = pathname + hash;

    if (target && lastRoute.current !== route) {
      const smooth = lastRoute.current?.split("#")[0] === pathname &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: smooth ? "smooth" : "instant" });
    } else if (previous !== undefined) {
      window.scrollTo({ top: previous, behavior: "instant" });
    } else if (lastRoute.current !== route) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    lastRoute.current = route;
    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [key, pathname, hash, navigationType]);

  return null;
}
