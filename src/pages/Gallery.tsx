import Catalog from "@/components/Catalog";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

export default function Gallery() {
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO
        title="Gallery - FRP Planter Projects by Riverstone Garden Decor"
        description="See Riverstone’s fiberglass planters in homes, gardens and commercial spaces, along with shapes and finishes from our Bengaluru workshop."
        keywords="FRP planter gallery, fiberglass planter projects, custom planters bangalore, planter designs"
        canonicalUrl="https://www.riverstonegardendecor.com/gallery"
      />
      <PageIntro label="Gallery" title={<>Planters <em>in place.</em></>}
        description="A look at Riverstone planters in homes, gardens and commercial spaces, with details from the workshop." />
      <Catalog gallery />
    </main>
  );
}
