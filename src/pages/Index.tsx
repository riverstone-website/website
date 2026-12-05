import { lazy, Suspense, useEffect, useRef, type PointerEvent } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Box, Feather, SlidersHorizontal, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import SEO from "@/components/SEO";

const FormStudio = lazy(() => import("@/components/FormStudio"));
const heroImage = "/images/studio/courtyard.jpg";

const collections = [
  { name: "Round planters", key: "Rounds", image: "/images/Rounds/WhatsApp Image 2025-11-27 at 15.02.03_1d345f9a.jpg", alt: "Two charcoal round planters outdoors" },
  { name: "Cylinders", key: "CYLINDER", image: "/images/CYLINDER/IMG20230204100951.jpg", alt: "Three white ribbed cylindrical planters" },
  { name: "Bowls", key: "BOWL", image: "/images/BOWL/WhatsApp Image 2025-11-27 at 15.02.10_f9b14c57.jpg", alt: "Wide fiberglass bowl planter set among garden foliage" },
];

const qualities = [
  { label: "Lightweight fiberglass", icon: Feather },
  { label: "Made for indoors & out", icon: Sun },
  { label: "Custom sizes & finishes", icon: SlidersHorizontal },
];

export default function Index() {
  const main = useRef<HTMLElement>(null);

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
      <SEO ogImage={`https://www.riverstonegardendecor.com${heroImage}`} />
      <section className="home-hero" aria-labelledby="hero-title" onPointerMove={moveHero} onPointerLeave={(event) => {
        event.currentTarget.style.removeProperty("--pan-x");
        event.currentTarget.style.removeProperty("--pan-y");
      }}>
        <div className="hero-art"><img src={heroImage} alt="" width="1774" height="887" fetchPriority="high" /></div>
        <div className="hero-shade" />
        <div className="hero-light" />
        <div className="hero-content">
          <p className="eyebrow"><span /> Designed &amp; made in Bengaluru</p>
          <h1 id="hero-title">Rooted in <em>design.</em></h1>
          <p className="hero-description">Sculptural fiberglass planters for spaces that live and grow.</p>
          <Link className="studio-button button-lime" to="/products" viewTransition>Explore the collection <ArrowUpRight aria-hidden="true" size={18} /></Link>
        </div>
        <div className="hero-bottom">
          <Link className="hero-scroll" to="#collection"><ArrowDown aria-hidden="true" size={16} /> Scroll to discover</Link>
          <Link className="hero-3d" to="#form-studio"><Box aria-hidden="true" size={17} /> Explore in 3D <ArrowUpRight aria-hidden="true" size={15} /></Link>
        </div>
      </section>

      <div className="quality-strip studio-wrap" aria-label="Planter features">
        {qualities.map(({ icon: Icon, label }) => <div key={label}><Icon aria-hidden="true" size={20} /><span>{label}</span></div>)}
      </div>

      <section id="collection" className="studio-wrap home-section">
        <div className="section-heading" data-reveal>
          <div>
            <p className="eyebrow"><span /> The collection</p>
            <h2>Find your <em>form.</em></h2>
          </div>
          <Link className="text-arrow" to="/products" viewTransition>View all planters <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="collection-grid" data-reveal>
          {collections.map(({ name, key, image, alt }) => (
            <Link className="collection-card" to={`/products?shape=${key}`} key={key} viewTransition>
              <div className="collection-card-image"><img src={image} alt={alt} loading="lazy" /></div>
              <div className="collection-card-label"><h3>{name}</h3><span><ArrowUpRight size={19} aria-hidden="true" /></span></div>
            </Link>
          ))}
        </div>
      </section>

      <section id="form-studio" className="form-section">
        <div className="studio-wrap">
          <Suspense fallback={<div className="studio-loading" aria-live="polite">Loading the 3D viewer…</div>}><FormStudio /></Suspense>
        </div>
      </section>

      <section className="studio-wrap home-section story-section">
        <Link className="story-image" to="/gallery" viewTransition data-reveal>
          <img src="/images/Rounds/WhatsApp Image 2025-11-27 at 15.02.14_78e21266.jpg" alt="Riverstone planters in a planted garden courtyard" loading="lazy" />
          <span>Explore the gallery <ArrowUpRight size={17} aria-hidden="true" /></span>
        </Link>
        <div className="story-copy" data-reveal>
          <p className="eyebrow"><span /> Our story</p>
          <h2>From workshop <em>to landscape.</em></h2>
          <p>We’ve spent over 15 years making fiberglass planters in Bengaluru. We work with homeowners, architects and landscapers to find the right shape, scale and finish for each space.</p>
          <Link className="text-arrow" to="/why-choose-us" viewTransition>Meet Riverstone <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>
    </main>
  );
}
