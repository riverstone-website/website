import { useSite } from "@/content/store";
import Catalog from "@/components/Catalog";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

export default function Gallery() {
  const { text, visible } = useSite();
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO
        title={text("gallery", "seoTitle")}
        description={text("gallery", "seoDescription")}
        keywords={text("gallery", "seoKeywords")}
        canonicalUrl="https://www.riverstonegardendecor.com/gallery"
      />
      <PageIntro label={text("gallery", "pageLabel")} title={<>{text("gallery", "text") + " "}<em>{text("gallery", "accent")}</em></>}
        description={text("gallery", "pageDescription")} />
      {visible("gallery.catalog") && (<Catalog gallery />)}
    </main>
  );
}
