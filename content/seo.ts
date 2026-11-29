/**
 * Search metadata per branch. The root layout carries only brand-wide
 * defaults; each landing page pulls its own entry so titles, descriptions,
 * social cards, canonical URLs, and structured data name the right city.
 */
export const SITE_URL = "https://www.edengarden.co.il";
export const BRAND = "Garden of Eden";

export interface BranchSeo {
  key: "haifa" | "kiryat_ata";
  path: string;
  cityHe: string;
  title: string;
  description: string;
  keywords: readonly string[];
  address: { street: string; city: string; postalCode?: string };
  geo: { lat: number; lng: number } | null;
  phone: string;
  email: string;
  /** schema.org openingHoursSpecification text, null until known. */
  openingHours: readonly string[] | null;
  /** Where the page sends a parent who wants to join. */
  joinUrl: string;
}

export const BRANCH_SEO: Record<BranchSeo["key"], BranchSeo> = {
  haifa: {
    key: "haifa",
    path: "/",
    cityHe: "חיפה",
    title: "אקדמיה לכדורגל בחיפה | אימוני כדורגל לילדים ולנוער",
    description:
      "אקדמיה לכדורגל בחיפה: אימוני כדורגל לילדים ולנוער, אימוני כדורגל אישיים, פיתוח שחקני כדורגל וכושר גופני לכדורגלנים, עם ליווי מנטלי ותזונתי.",
    keywords: [
      "אקדמיה לכדורגל",
      "אקדמיה לכדורגל חיפה",
      "אימוני כדורגל בחיפה",
      "אימוני כדורגל לילדים",
      "אימוני כדורגל לנוער",
      "אימוני כדורגל אישיים",
      "מאמן כדורגל אישי",
      "פיתוח שחקני כדורגל",
      "שיפור יכולות בכדורגל",
      "כושר גופני לכדורגלנים",
      "garden of eden",
    ],
    address: { street: "שלמה המלך 57", city: "חיפה" },
    geo: { lat: 32.81152907364922, lng: 34.95703787613971 },
    phone: "+972-52-577-9446",
    email: "gardenofeden22250@gmail.com",
    openingHours: ["Su-Th 08:00-21:00", "Fr 08:00-15:00"],
    joinUrl: `${SITE_URL}/join?branch=haifa`,
  },
  kiryat_ata: {
    key: "kiryat_ata",
    path: "/kiryat-ata",
    cityHe: "קריית אתא",
    title: "אקדמיה לכדורגל בקריית אתא | אימוני כדורגל בקריות",
    description:
      "אימוני כדורגל לילדים ולנוער בקריית אתא ובקריות, בקבוצות קטנות, עם פיתוח שחקני כדורגל וליווי מנטלי ותזונתי. בוחרים מסלול, נרשמים ומשלמים באתר.",
    keywords: [
      "אקדמיה לכדורגל",
      "אקדמיה לכדורגל קריית אתא",
      "אימוני כדורגל בקריות",
      "אימוני כדורגל בקריית אתא",
      "אימוני כדורגל לילדים",
      "אימוני כדורגל לנוער",
      "חוג כדורגל קריית אתא",
      "פיתוח שחקני כדורגל",
      "garden of eden",
    ],
    address: { street: "דרך חיפה 18", city: "קריית אתא" },
    geo: null,
    phone: "+972-52-577-9446",
    email: "Gardenkrayot@gmail.com",
    openingHours: null,
    joinUrl: `${SITE_URL}/join?branch=kiryat_ata`,
  },
};

/** The Next.js metadata block for one branch's landing page. */
export function branchMetadata(seo: BranchSeo) {
  const url = `${SITE_URL}${seo.path}`;
  const fullTitle = `${BRAND} - ${seo.title}`;
  return {
    title: fullTitle,
    description: seo.description,
    keywords: [...seo.keywords],
    alternates: { canonical: seo.path },
    openGraph: {
      type: "website" as const,
      locale: "he_IL",
      url,
      siteName: BRAND,
      title: fullTitle,
      description: seo.description,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: `${BRAND} - ${seo.cityHe}` }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: fullTitle,
      description: seo.description,
      images: ["/og-image.png"],
    },
  };
}
