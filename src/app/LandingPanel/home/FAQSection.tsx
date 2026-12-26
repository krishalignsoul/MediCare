import Container from "@/components/Container/Container";
import FAQ from "@/components/FAQ/FAQ";
import { faq } from "@/content/LandingPanel/Home/faq";

export default function FAQSection() {
  return (
    <section id="faq" className="-scroll-mt-12 py-28 sm:py-40">
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-20">
        <h2 className="max-w-[9ch] text-display font-medium">{faq.title}</h2>
        <FAQ items={faq.items} />
      </Container>
    </section>
  );
}
