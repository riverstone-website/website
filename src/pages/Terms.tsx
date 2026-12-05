import SEO from "@/components/SEO";
import PageIntro from "@/components/PageIntro";

const Terms = () => {
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title="Terms | Riverstone Garden Decor" canonicalUrl="https://www.riverstonegardendecor.com/terms" />
      <PageIntro label="Terms" title={<>Terms &amp; <em>conditions.</em></>} />

      <div className="policy-content">
        <p className="text-lg">
          Welcome to Riverstone Garden Decor. By accessing and using our website, you agree
          to comply with and be bound by the following terms and conditions.
        </p>

        <section>
          <h2>Use of Website</h2>
          <p>
            This website and its content are provided for informational purposes. You may not
            use this website for any unlawful purpose or in any way that might damage the website.
          </p>
        </section>

        <section>
          <h2>Products and Services</h2>
          <p>
            All products and services are subject to availability. We reserve the right to
            discontinue any product at any time.
          </p>
        </section>

        <section>
          <h2>Intellectual Property</h2>
          <p>
            All content on this website, including text, graphics, logos, and images, is the
            property of Riverstone Garden Decor and is protected by copyright laws.
          </p>
        </section>

        <section>
          <h2>Contact Information</h2>
          <p>
            For any questions regarding these terms, please contact us at{" "}
            <a
              href="mailto:sourav@riverstonegardendecor.com"
              className="text-accent hover:underline"
            >
              sourav@riverstonegardendecor.com
            </a>
          </p>
        </section>
      </div>
    </main>
  );
};

export default Terms;
