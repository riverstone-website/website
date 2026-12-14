import { useSite } from "@/content/store";
import SEO from "@/components/SEO";
import PageIntro from "@/components/PageIntro";

const Privacy = () => {
  const { text, visible } = useSite();
  const email = text("brand", "email");
  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO title={text("privacy", "seoTitle")} canonicalUrl="https://www.riverstonegardendecor.com/privacy" />
      <PageIntro label={text("privacy", "pageLabel")} title={<>{text("privacy", "text") + " "}<em>{text("privacy", "accent")}</em></>} />

      {visible("privacy.content") && (<div className="policy-content">
        <p className="text-lg">{text("privacy.content", "paragraph")}</p>

        <section>
          <h2>{text("privacy.content", "heading")}</h2>
          <p>{text("privacy.content", "paragraph2")}</p>
        </section>

        <section>
          <h2>{text("privacy.content", "heading2")}</h2>
          <p>{text("privacy.content", "paragraph3")}</p>
        </section>

        <section>
          <h2>{text("privacy.content", "heading3")}</h2>
          <p>{text("privacy.content", "paragraph4")}{" "}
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

export default Privacy;
