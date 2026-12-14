import { SiteLink as Link } from "@/content/site";
import { imagePosition, useSite } from "@/content/store";
import { lazy, Suspense, useEffect, useRef, type PointerEvent } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Box, Feather, SlidersHorizontal, Sun } from "lucide-react";
import SEO from "@/components/SEO";
import InstagramShowcase from "@/components/InstagramShowcase";

const FormStudio = lazy(() => import("@/components/FormStudio"));
const featuredCategories = ["Rounds", "CYLINDER", "BOWL"];
const qualities = [
  { key: "lightweight", icon: Feather },
  { key: "indoorOutdoor", icon: Sun },
  { key: "custom", icon: SlidersHorizontal },
];

export default function Index() {
  const { text, visible, photo } = useSite();
  const main = useRef<HTMLElement>(null);
  const hero = photo("home.hero", "photo");
  const story = photo("home.story", "photo");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.animate([
          { opacity: 0.4, transform: "translateY(22px)" },
          { opacity: 1, transform: "translateY(0)" },
        ], { duration: 650, easing: "cubic-bezier(.2,.7,.3,1)" });
      }
    }, { threshold: 0.12 });

    main.current?.querySelectorAll("[data-reveal]").forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  function moveHero(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = event.currentTarget;
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    hero.style.setProperty("--pan-x", `${(0.5 - x) * 19}px`);
    hero.style.setProperty("--pan-y", `${(0.5 - y) * 13}px`);
    hero.style.setProperty("--light-x", `${x * 100}%`);
    hero.style.setProperty("--light-y", `${y * 100}%`);
  }

  return (
    <main id="main-content" ref={main}>
      <SEO ogImage={hero.src} />
      {visible("home.hero") && (<section className="home-hero" aria-labelledby="hero-title" onPointerMove={moveHero} onPointerLeave={(event) => {
        event.currentTarget.style.removeProperty("--pan-x");
        event.currentTarget.style.removeProperty("--pan-y");
      }}>
        <div className="hero-art"><img src={hero.src} alt={hero.alt} style={imagePosition(hero)} width="1774" height="887" fetchPriority="high" /></div>
        <div className="hero-shade" />
        <div className="hero-light" />
        <div className="hero-content">
          <p className="eyebrow"><span />{" " + text("home.hero", "eyebrow")}</p>
          <h1 id="hero-title">{text("home.hero", "headingStart") + " "}<em>{text("home.hero", "headingAccent")}</em></h1>
          <p className="hero-description">{text("home.hero", "description")}</p>
          <Link className="studio-button button-lime" to="/products" viewTransition>{text("home.hero", "primaryButton") + " "}<ArrowUpRight aria-hidden="true" size={18} /></Link>
        </div>
        <div className="hero-bottom">
          <Link className="hero-scroll" to="#collection"><ArrowDown aria-hidden="true" size={16} />{" " + text("home.hero", "scrollButton")}</Link>
          <Link className="hero-3d" to="#form-studio"><Box aria-hidden="true" size={17} />{" " + text("home.hero", "viewerButton") + " "}<ArrowUpRight aria-hidden="true" size={15} /></Link>
        </div>
      </section>)}

      {visible("home.qualities") && (<div className="quality-strip studio-wrap" aria-label={text("home.qualities", "accessibleLabel")}>
        {qualities.map(({ icon: Icon, key }) => <div key={key}><Icon aria-hidden="true" size={20} /><span>{text("home.qualities", key)}</span></div>)}
      </div>)}

      {visible("home.collection") && (<section id="collection" className="studio-wrap home-section">
        <div className="section-heading" data-reveal>
          <div>
            <p className="eyebrow"><span />{" " + text("home.collection", "paragraph")}</p>
            <h2>{text("home.collection", "heading") + " "}<em>{text("home.collection", "accent")}</em></h2>
          </div>
          <Link className="text-arrow" to="/products" viewTransition>{text("home.collection", "button") + " "}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="collection-grid" data-reveal>
          {featuredCategories.map(key => {
            const image = photo("home.collection", key);
            return (
            <Link className="collection-card" to={`/products?shape=${key}`} key={key} viewTransition>
              <div className="collection-card-image"><img src={image.src} alt={image.alt} style={imagePosition(image)} loading="lazy" /></div>
              <div className="collection-card-label"><h3>{text("home.collection", key)}</h3><span><ArrowUpRight size={19} aria-hidden="true" /></span></div>
            </Link>
            );
          })}
        </div>
      </section>)}

      {visible("home.viewer") && (<section id="form-studio" className="form-section">
        <div className="studio-wrap">
          <Suspense fallback={<div className="studio-loading" aria-live="polite">{text("home.viewer", "text")}</div>}><FormStudio /></Suspense>
        </div>
      </section>)}

      {visible("home.story") && (<section className="studio-wrap home-section story-section">
        <Link className="story-image" to="/gallery" viewTransition data-reveal>
          <img src={story.src} alt={story.alt} style={imagePosition(story)} loading="lazy" />
          <span>{text("home.story", "text") + " "}<ArrowUpRight size={17} aria-hidden="true" /></span>
        </Link>
        <div className="story-copy" data-reveal>
          <p className="eyebrow"><span />{" " + text("home.story", "paragraph")}</p>
          <h2>{text("home.story", "heading") + " "}<em>{text("home.story", "accent")}</em></h2>
          <p>{text("home.story", "paragraph2")}</p>
          <Link className="text-arrow" to="/why-choose-us" viewTransition>{text("home.story", "button") + " "}<ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>)}
      {visible("home.instagram") && <InstagramShowcase />}
    </main>
  );
}
