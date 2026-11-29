import type { FaqItem } from "../../../content/landing-faq";

/**
 * schema.org FAQPage for the questions a landing page shows. Google shows FAQ
 * rich results only for a few kinds of sites now, but the markup still tells
 * search engines and AI answers which questions the page settles. Rendered as
 * a JSON script: browsers never execute it, so CSP script rules do not apply.
 */
export function FaqJsonLd({ items }: { items: readonly FaqItem[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
