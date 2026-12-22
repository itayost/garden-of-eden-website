import type { Metadata } from "next";
import { KADURGLAN360 } from "../../../content/kadurglan360";
import { Header, Hero, Problem, Studio } from "@/features/kadurglan360/components/TopSections";
import {
  Inside,
  Steps,
  Team,
  Faq,
  Final,
  Footer,
  WhatsAppButton,
} from "@/features/kadurglan360/components/LowerSections";
import { StickyCta } from "@/features/kadurglan360/components/StickyCta";
import { MetaPixel } from "@/features/meta-ads/components/MetaPixel";
import styles from "@/features/kadurglan360/components/kadurglan360.module.css";

export const metadata: Metadata = {
  title: { absolute: KADURGLAN360.title },
  description: KADURGLAN360.description,
  alternates: { canonical: KADURGLAN360.path },
  openGraph: {
    title: KADURGLAN360.title,
    description: KADURGLAN360.shareDescription,
    url: KADURGLAN360.path,
    type: "website",
    locale: "he_IL",
    siteName: "Garden of Eden",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: KADURGLAN360.title }],
  },
};

/**
 * The כדורגלן 360 landing page: the digital community on Skool, with a 7-day
 * free trial. Every signup button goes to Skool with the ad's parameters.
 */
export default function Kadurglan360Page() {
  return (
    <div className={styles.root}>
      <Header />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <Problem />
        <Studio />
        <Inside />
        <Steps />
        <Team />
        <Faq />
        <Final />
      </main>
      <Footer />
      <StickyCta />
      <WhatsAppButton />
      <MetaPixel />
    </div>
  );
}
