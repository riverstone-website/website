import { SiteLink as Link } from "@/content/site";
import { imagePosition, useSite } from "@/content/store";
import { ArrowUpRight } from "lucide-react";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

const benefits = [1, 2, 3, 4, 5, 6];

export default function AboutFiberglass() {
  const { text, visible, photo } = useSite();
  const image = photo("materials.process", "photo");
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title={text("materials", "seoTitle")}
        description={text("materials", "seoDescription")}
        canonicalUrl="https://www.riverstonegardendecor.com/about-fiberglass" />
      <PageIntro label={text("materials", "pageLabel")} title={<>{text("materials", "text") + " "}<em>{text("materials", "accent")}</em></>}
        description={text("materials", "pageDescription")} />
      {visible("materials.process") && (<section className="editorial-split">
        <img src={image.src} alt={image.alt} style={imagePosition(image)} loading="lazy" />
        <div>
          <p className="eyebrow"><span />{" " + text("materials.process", "paragraph")}</p>
          <h2>{text("materials.process", "heading") + " "}<em>{text("materials.process", "accent")}</em></h2>
          <p>{text("materials.process", "paragraph2")}</p>
          <p>{text("materials.process", "paragraph3")}</p>
          <Link className="text-arrow" to="/products" viewTransition>{text("materials.process", "button") + " "}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>)}
      {visible("materials.benefits") && (<section className="details-section">
        <h2>{text("materials.benefits", "heading") + " "}<em>{text("materials.benefits", "accent")}</em></h2>
        <dl className="details-grid">
          {benefits.map(item => <div key={item}><dt>{text("materials.benefits", "title" + item)}</dt><dd>{text("materials.benefits", "description" + item)}</dd></div>)}
        </dl>
      </section>)}
    </main>
  );
}
