import { TERMS_SECTIONS, VALIDITY_LINE, type TermsSection } from "./terms-kiryat-ata";

/**
 * תקנון סניף חיפה: the קריית אתא terms word for word, with Haifa's own plans.
 *
 * Written from the Haifa price poster on 2026-11-09 for the owner to review.
 * The version string is stored on every signed agreement, so changing the
 * text means bumping it. From 2026-12-haifa each plan's validity is the one
 * the catalog sets, as in קריית אתא (VALIDITY_LINE).
 */
export const HAIFA_TERMS_VERSION = "2026-12-haifa";

const HAIFA_PLANS: TermsSection = {
  title: "המסלולים",
  items: [
    "מנוי חודשי 2 אימונים בשבוע.",
    "מנוי חודשי אימון אחד בשבוע.",
    "מנוי חודשי ללא הגבלה: אימונים ללא הגבלה.",
    "מסלול היכרות: 2 אימונים, לשחקן חדש בלבד, פעם אחת.",
    "כרטיסיית 10 אימונים.",
    VALIDITY_LINE,
    "אימון נספר כאשר החניך משובץ ללוח האימונים של אותו יום.",
  ],
};

export const HAIFA_TERMS_SECTIONS: readonly TermsSection[] = [
  HAIFA_PLANS,
  ...TERMS_SECTIONS.filter((s) => s.title !== HAIFA_PLANS.title),
];
