import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

const benefits = [
  ["Lightweight", "Fiberglass weighs less than stone or concrete, which makes large planters easier to move and install on balconies, decks and rooftops."],
  ["Weather-resistant", "An automotive-grade finish protects against moisture and UV exposure. Our planters are suitable for indoor and outdoor use."],
  ["Moisture & drainage", "Order a sealed planter for indoor floors, or ask for pre-drilled drainage holes for outdoor planting. The fiberglass shell itself does not absorb water."],
  ["Over 20 finish options", "Choose from matte, gloss, satin and metallic finishes. We can also match custom RAL colours."],
  ["Shapes at every scale", "From tabletop bowls to planters big enough for trees, the collection includes rectangles, squares, rounds, urns, cylinders and custom forms."],
  ["Retail & wholesale", "Order single pieces or ask us about wholesale pricing for larger projects."],
];

export default function AboutFiberglass() {
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title="About Fiberglass Planters - FRP Planter Benefits & Features"
        description="Learn how Riverstone makes fiberglass planters and explore the options for size, finish and drainage."
        canonicalUrl="https://www.riverstonegardendecor.com/about-fiberglass" />
      <PageIntro label="Materials" title={<>Why <em>fiberglass?</em></>}
        description="Fiber-reinforced plastic (FRP) combines glass fibres and resin to create lighter planters with a wide choice of shapes and finishes." />
      <section className="editorial-split">
        <img src="/images/CYLINDER/IMG20230204100951.jpg" alt="Three ribbed fiberglass planters in different sizes" loading="lazy" />
        <div>
          <p className="eyebrow"><span /> How it’s made</p>
          <h2>From mould <em>to finish.</em></h2>
          <p>We lay sheets of woven glass fibre over a mould and bind them with resin. Once the resin hardens, the planter is removed, sanded and painted with an automotive-grade finish.</p>
          <p>The moulding process gives us room to work with curved, tapered and geometric forms in a range of scales.</p>
          <Link className="text-arrow" to="/products" viewTransition>Browse the collection <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
      <section className="details-section">
        <h2>Built for <em>your space.</em></h2>
        <dl className="details-grid">
          {benefits.map(([name, description]) => <div key={name}><dt>{name}</dt><dd>{description}</dd></div>)}
        </dl>
      </section>
    </main>
  );
}
