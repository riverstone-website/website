import { SiteLink as Link } from "@/content/site";
import { useSite } from "@/content/store";
import { ArrowUpRight } from "lucide-react";
import Catalog from "@/components/Catalog";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

export default function Products() {
  const { text, visible } = useSite();
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO
        title={text("products", "seoTitle")}
        description={text("products", "seoDescription")}
        keywords={text("products", "seoKeywords")}
        canonicalUrl="https://www.riverstonegardendecor.com/products"
      />
      <PageIntro label={text("products", "pageLabel")} title={<>{text("products", "text") + " "}<em>{text("products", "accent")}</em></>}
        description={text("products", "pageDescription")} />
      {visible("products.catalog") && (<Catalog />)}
      {visible("products.callout") && (<div className="interior-callout">
        <h2>{text("products.callout", "heading") + " "}<em>{text("products.callout", "accent")}</em></h2>
        <p>{text("products.callout", "paragraph")}</p>
        <Link className="text-arrow" to="/about-fiberglass" viewTransition>{text("products.callout", "button") + " "}<ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>)}
    </main>
  );
}
