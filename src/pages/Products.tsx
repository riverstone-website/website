import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import Catalog from "@/components/Catalog";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

export default function Products() {
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO
        title="FRP Planters & Products - Riverstone Garden Decor Bangalore"
        description="Browse Riverstone’s collection of lightweight, weather-resistant fiberglass planters, available in a range of shapes, sizes and finishes."
        keywords="FRP planters, fiberglass planters, custom planters, outdoor planters"
        canonicalUrl="https://www.riverstonegardendecor.com/products"
      />
      <PageIntro label="Collection" title={<>Planter <em>collection.</em></>}
        description="Find a form for your space. Explore the fiberglass planter range, along with murals and water features." />
      <Catalog />
      <div className="interior-callout">
        <h2>Why <em>fiberglass?</em></h2>
        <p>Lightweight, weather-resistant and easy to maintain. Explore the material behind our planters.</p>
        <Link className="text-arrow" to="/about-fiberglass" viewTransition>About fiberglass <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
    </main>
  );
}
