import { SiteLink as Link } from "@/content/site";
import { useSite } from "@/content/store";
import { ArrowUpRight } from "lucide-react";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

export default function NotFound() {
  const { text } = useSite();
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title={text("notFound", "seoTitle")} />
      <PageIntro label={text("notFound", "pageLabel")} title={<>{text("notFound", "text") + " "}<em>{text("notFound", "accent")}</em></>} description={text("notFound", "pageDescription")} />
      <Link to="/" className="studio-button button-lime" viewTransition>{text("notFound", "button") + " "}<ArrowUpRight size={18} aria-hidden="true" /></Link>
    </main>
  );
}
