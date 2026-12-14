import { useSite } from "@/content/store";
import SEO from "@/components/SEO";
import PageIntro from "@/components/PageIntro";

const Terms = () => {
  const { text, visible } = useSite();
  const email = text("brand", "email");
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title={text("terms", "seoTitle")} canonicalUrl="https://www.riverstonegardendecor.com/terms" />
      <PageIntro label={text("terms", "pageLabel")} title={<>{text("terms", "text") + " "}<em>{text("terms", "accent")}</em></>} />

      {visible("terms.content") && (<div className="policy-content">
        <p className="text-lg">{text("terms.content", "paragraph")}</p>

        <section>
          <h2>{text("terms.content", "heading")}</h2>
          <p>{text("terms.content", "paragraph2")}</p>
        </section>

        <section>
          <h2>{text("terms.content", "heading2")}</h2>
          <p>{text("terms.content", "paragraph3")}</p>
        </section>

        <section>
          <h2>{text("terms.content", "heading3")}</h2>
          <p>{text("terms.content", "paragraph4")}</p>
        </section>

        <section>
          <h2>{text("terms.content", "heading4")}</h2>
          <p>{text("terms.content", "paragraph5")}{" "}
            <a
              href={"mailto:" + encodeURIComponent(email).replace("%40", "@")}
              className="text-accent hover:underline"
            >{email}</a>
          </p>
        </section>
      </div>)}
    </main>
  );
};

export default Terms;
