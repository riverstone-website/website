import PageIntro from "@/components/PageIntro";
import SEO from "@/components/SEO";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQs = () => {
  const faqs = [
    {
      question: "What are FRP planters?",
      answer: "FRP (Fiber Reinforced Plastic) planters are made from a composite material combining glass fibers and resin, creating lightweight yet durable containers perfect for plants."
    },
    {
      question: "Are fiberglass planters suitable for outdoor use?",
      answer: "Yes! Our fiberglass planters are specifically designed for both indoor and outdoor use. They are weather-resistant, UV-protected, and can withstand various climate conditions."
    },
    {
      question: "How do I clean my fiberglass planter?",
      answer: "Simply use mild soap and water with a soft cloth. Avoid abrasive cleaners or harsh chemicals that might damage the finish."
    },
    {
      question: "Can I customize the size and color?",
      answer: "Absolutely! We offer custom-made solutions to match your specific requirements in terms of size, shape, color, and style."
    },
    {
      question: "How long do fiberglass planters last?",
      answer: "With proper care, our fiberglass planters can last for many years. They are resistant to cracking, fading, and deterioration."
    },
    {
      question: "Do you offer bulk orders?",
      answer: "Yes, we cater to both individual and bulk orders for residential and commercial projects."
    }
  ];

  return (
    <main id="main-content" className="studio-wrap interior-page">
      <SEO
        title="FAQs - Fiberglass Planters Questions Answered | Riverstone"
        description="Find answers to common questions about FRP planters. Learn about customization, maintenance, durability, and more from Riverstone Garden Decor."
        keywords="FRP planter FAQs, fiberglass planter questions, planter care, custom planters, planter maintenance"
        canonicalUrl="https://www.riverstonegardendecor.com/faqs"
      />
      <PageIntro label="FAQs" title={<>Frequently asked <em>questions.</em></>} description="Where to use fiberglass planters, how to care for them and what you can customise." />
      <div className="faq-list">
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, index) => (
            <AccordionItem key={index} value={`item-${index}`} className="faq-item">
              <AccordionTrigger className="faq-question">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="faq-answer">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </main>
  );
};

export default FAQs;
