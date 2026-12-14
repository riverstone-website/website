import { SiteLink as Link } from "@/content/site";
import { imagePosition, useSite } from "@/content/store";
import { ArrowUpRight } from "lucide-react";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

const services = [1, 2, 3];

export default function WhyChooseUs() {
  const { text, visible, photo } = useSite();
  const image = photo("story.workshop", "photo");
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title={text("story", "seoTitle")}
        description={text("story", "seoDescription")}
        canonicalUrl="https://www.riverstonegardendecor.com/why-choose-us" />
      <PageIntro label={text("story", "pageLabel")} title={<>{text("story", "text") + " "}<em>{text("story", "accent")}</em></>}
        description={text("story", "pageDescription")} />
      {visible("story.workshop") && (<section className="editorial-split">
        <img src={image.src} alt={image.alt} style={imagePosition(image)} loading="lazy" />
        <div>
          <p className="eyebrow"><span />{" " + text("story.workshop", "paragraph")}</p>
          <h2>{text("story.workshop", "heading") + " "}<em>{text("story.workshop", "accent")}</em></h2>
          <p>{text("story.workshop", "paragraph2")}</p>
          <p>{text("story.workshop", "paragraph3")}</p>
          <Link className="text-arrow" to="/gallery" viewTransition>{text("story.workshop", "button") + " "}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>)}
      {visible("story.services") && (<section className="details-section">
        <h2>{text("story.services", "heading") + " "}<em>{text("story.services", "accent")}</em></h2>
        <dl className="details-grid">
          {services.map(item => <div key={item}><dt>{text("story.services", "title" + item)}</dt><dd>{text("story.services", "description" + item)}</dd></div>)}
        </dl>
      </section>)}
    </main>
  );
}
