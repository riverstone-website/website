import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

const services = [
  ["Custom design", "Sizes, shapes, textures and colours made to suit a particular site, with matte, satin and gloss finishes."],
  ["Indoor & outdoor", "Lightweight, low-maintenance fiberglass for home gardens, lobbies, cafés, offices and public landscapes."],
  ["Retail & wholesale", "Individual planters for homeowners and bulk orders for architects, landscapers, retailers and developers."],
];

export default function WhyChooseUs() {
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title="Our Story | Riverstone Garden Decor"
        description="Meet the Bengaluru fiberglass planter maker with over 15 years of experience creating planters for homes, gardens and commercial spaces."
        canonicalUrl="https://www.riverstonegardendecor.com/why-choose-us" />
      <PageIntro label="Our story" title={<>Made to <em>grow with you.</em></>}
        description="Riverstone designs and makes fiberglass planters in Bengaluru for homes, landscapes and commercial spaces across India." />
      <section className="editorial-split">
        <img src="/images/home%20page/1.jpg" alt="Green planters in a sunlit interior" loading="lazy" />
        <div>
          <p className="eyebrow"><span /> The Riverstone workshop</p>
          <h2>15+ years <em>in the making.</em></h2>
          <p>Founded by Sourav Vinay, Riverstone began with the idea that a planter could change how a space feels. Over the past 15 years, we’ve grown from a small Bengaluru business into a manufacturer and exporter serving residential, commercial and hospitality projects.</p>
          <p>Our in-house design and production team works with architects, landscapers and interior designers to develop forms and finishes suited to their projects.</p>
          <Link className="text-arrow" to="/gallery" viewTransition>See the gallery <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
      <section className="details-section">
        <h2>Working with <em>Riverstone.</em></h2>
        <dl className="details-grid">
          {services.map(([name, description]) => <div key={name}><dt>{name}</dt><dd>{description}</dd></div>)}
        </dl>
      </section>
    </main>
  );
}
