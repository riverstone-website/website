import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";

export default function NotFound() {
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title="Page not found | Riverstone Garden Decor" />
      <PageIntro label="404" title={<>Page <em>not found.</em></>} description="The page you’re looking for may have moved." />
      <Link to="/" className="studio-button button-lime" viewTransition>Back to Riverstone <ArrowUpRight size={18} aria-hidden="true" /></Link>
    </main>
  );
}
