import type { Metadata } from "next";
import {
  Navbar,
  Hero,
  About,
  BranchServices,
  Staff,
  Testimonials,
  FAQ,
  Contact,
  Footer,
} from "@/components/landing";
import { MotionProvider } from "@/components/MotionProvider";
import { loadLandingCatalog } from "@/features/enrollment/lib/catalog";
import { KIRYAT_ATA_LANDING } from "../../../content/landing-kiryat-ata";
import { BRANCH_SEO, branchMetadata } from "../../../content/seo";
import { shownBlurb } from "@/lib/plans/blurb";
import { faqFor } from "../../../content/landing-faq";
import { LocalBusinessJsonLd } from "@/components/seo/LocalBusinessJsonLd";
import { FaqJsonLd } from "@/components/seo/FaqJsonLd";

export const metadata: Metadata = branchMetadata(BRANCH_SEO.kiryat_ata);

/**
 * The prices come from the database, so the page cannot be frozen at build
 * time. Editing a product through /admin revalidates this path for an
 * immediate update; the hourly window is the fallback for a price changed
 * straight in the database, which no server action hears about.
 */
export const revalidate = 3600;

/**
 * The קריית אתא landing page: the Haifa page's sections with branch copy,
 * prices from plan_products, and every "הצטרפו" leading to /join.
 */
export default async function KiryatAtaPage() {
  const products = await loadLandingCatalog("kiryat_ata");
  const { hero, about, services, location, branchName, faqOverrides, faqOmit } = KIRYAT_ATA_LANDING;

  return (
    <MotionProvider>
      <main id="main-content" tabIndex={-1} className="outline-none bg-paper">
        <LocalBusinessJsonLd
          seo={BRANCH_SEO.kiryat_ata}
          offers={products.map((p) => ({ name: p.name_he, price: p.price_ils, description: shownBlurb(p.blurb_he) }))}
        />
        <FaqJsonLd items={faqFor({ overrides: faqOverrides, omit: faqOmit })} />
        <Navbar
          otherBranch={{ label: "סניף חיפה", href: "/" }}
          ctaHref="#services"
          ctaLabel="הצטרפו עכשיו"
        />
        <Hero
          eyebrow={hero.eyebrow}
          titleStart={hero.titleStart}
          titleAccent={hero.titleAccent}
          titleEnd={hero.titleEnd}
          subtitle={hero.subtitle}
          ctaLabel={hero.ctaLabel}
          ctaHref={hero.ctaHref}
          imageSrc={hero.imageSrc}
        />
        <About featureImages={about.featureImages} videoPoster={about.videoPoster} />
        <BranchServices
          branch="kiryat_ata"
          products={products}
          copy={{
            branchName,
            intro: services.subtitle,
            highlightedSlug: services.highlightedSlug,
            address: location.address,
            whatsapp: location.whatsapp,
            phone: location.phone,
            phoneDisplay: location.phoneDisplay,
          }}
        />
        <Staff />
        <Testimonials />
        <FAQ overrides={faqOverrides} omit={faqOmit} />
        <Contact
          location={{
            address: location.address,
            mapEmbedUrl: location.mapEmbedUrl,
            hours: location.hours,
            whatsapp: location.whatsapp,
            phone: location.phone,
            phoneDisplay: location.phoneDisplay,
            transport: [],
            moovitUrl: null,
          }}
        />
        <Footer />
      </main>
    </MotionProvider>
  );
}
