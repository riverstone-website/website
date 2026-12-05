import SEO from "@/components/SEO";
import PageIntro from "@/components/PageIntro";

const Privacy = () => {
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title="Privacy | Riverstone Garden Decor" canonicalUrl="https://www.riverstonegardendecor.com/privacy" />
      <PageIntro label="Privacy" title={<>Privacy <em>policy.</em></>} />

      <div className="policy-content">
        <p className="text-lg">
          At Riverstone Garden Decor, we are committed to protecting your privacy and ensuring
          the security of your personal information.
        </p>

        <section>
          <h2>Information We Collect</h2>
          <p>
            We collect information that you provide directly to us, including your name, email
            address, phone number, and any other information you choose to provide.
          </p>
        </section>

        <section>
          <h2>How We Use Your Information</h2>
          <p>
            We use the information we collect to provide, maintain, and improve our services,
            to communicate with you, and to fulfill your orders.
          </p>
        </section>

        <section>
          <h2>Contact Us</h2>
          <p>
            If you have any questions about this Privacy Policy, please contact us at{" "}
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

export default Privacy;
