/**
 * The Haifa landing page's price section, now fed by plan_products like
 * קריית אתא's. The rest of the Haifa page keeps its hardcoded copy. The
 * price cards' words are in landing-plans.ts.
 */
import { SITE_WHATSAPP, STAFF_PHONE } from "@/lib/whatsapp/site-numbers";

export const HAIFA_LANDING = {
  branchName: "חיפה",
  /** The page's one H1: the search phrases parents type, in plain words. */
  hero: {
    eyebrow: "סניף חיפה",
    titleStart: "אקדמיה לכדורגל",
    titleAccent: "Garden of Eden",
    titleEnd: "בחיפה",
    subtitle:
      "אימוני כדורגל לילדים ולנוער, אימונים אישיים, כושר גופני לכדורגלנים ומעטפת מנטלית ותזונתית, במקום אחד.",
  },
  services: {
    subtitle: "בוחרים מסלול, ממלאים את הסכם ההרשמה ומשלמים באתר. החשבונית מגיעה למייל.",
    /** The gold card on the branch poster. */
    highlightedSlug: "haifa_unlimited",
    /** Small print the poster carries under the address. */
    notes: ["* כל האימונים משולבים עם כדור"],
  },
  location: {
    address: "רחוב המלך שלמה 57, חיפה",
    whatsapp: SITE_WHATSAPP,
    phone: STAFF_PHONE,
    phoneDisplay: "052-5779446",
  },
} as const;
