import { useSite } from "@/content/store";
import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQs = () => {
  const { text, visible } = useSite();
  const faqs = [1, 2, 3, 4, 5, 6];

  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO
        title={text("faq", "seoTitle")}
        description={text("faq", "seoDescription")}
        keywords={text("faq", "seoKeywords")}
        canonicalUrl="https://www.riverstonegardendecor.com/faqs"
      />
      <PageIntro label={text("faq", "pageLabel")} title={<>{text("faq", "text") + " "}<em>{text("faq", "accent")}</em></>} description={text("faq", "pageDescription")} />
      {visible("faq.items") && (<div className="faq-list">
        <Accordion type="single" collapsible className="w-full">
          {faqs.map(item => (
            <AccordionItem key={item} value={"item-" + item} className="faq-item">
              <AccordionTrigger className="faq-question">
                {text("faq.items", "question" + item)}
              </AccordionTrigger>
              <AccordionContent className="faq-answer">
                {text("faq.items", "answer" + item)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>)}
    </main>
  );
};

export default FAQs;
