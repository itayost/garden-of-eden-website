import type { EnrollmentAgreement } from "@/types/plans";

/**
 * The declarations a parent makes on the הסכם התקשרות, word for word. The
 * form and the signed copy read them from here, so the copy always says what
 * was signed. The wording has not changed since the first agreement
 * (2026-09-10); a change to it needs a dated version, or older copies would
 * show words their parent never saw.
 */
export const HEALTH_DECLARATION =
  "אני מצהיר/ה כי החניך/ה כשיר/ה מבחינה בריאותית להשתתף בפעילות גופנית, ואין מניעה רפואית ידועה מלבד המפורט לעיל.";

/** The terms declaration in parts: the form links the two documents inside it. */
export const TERMS_DECLARATION = {
  before: "אני מאשר/ת כי קראתי את",
  terms: "תקנון גארדן אוף עדן",
  and: "ואת",
  cancellation: "מדיניות ביטול העסקה",
  after: "במלואם, הבנתי את תנאיהם, לרבות החזרים וחיוב, ואני מסכים/ה להם.",
} as const;

export const PAYMENT_DECLARATION =
  "אני מסמיך/ה את גארדן אוף עדן לחייב את אמצעי התשלום שנמסר בהתאם למסלול שנבחר, כמפורט בתקנון.";

export const PHOTO_NOTICE =
  "ידוע לי כי במהלך האימונים עשויים להיות צילומים לצורכי שיתוף ברשתות החברתיות של המועדון.";

export const PHOTO_ANSWERS = { yes: "מאשר/ת צילום", no: "לא מעוניין/ת בצילום" } as const;

export const SIGNATURE_STATEMENT =
  "בחתימתי מטה אני מאשר/ת כי כל הפרטים שמסרתי נכונים, וכי אני מקבל/ת על עצמי את תנאי הסכם זה ואת תקנון גארדן אוף עדן במלואם.";

type SignedAgreement = Pick<EnrollmentAgreement, "agreement_version" | "authorizes_payment" | "photo_consent">;

/** Keeps a version such as 2026-12-validity in its own order inside a Hebrew line. */
const LTR_START = "\u2066";
const LTR_END = "\u2069";

/**
 * What the parent declared, for the signed copy. A Plan given without
 * charging authorizes no payment: its parent never saw that declaration, so
 * the copy leaves it out.
 */
export function signedDeclarations(agreement: SignedAgreement): string[] {
  const { before, terms, and, cancellation, after } = TERMS_DECLARATION;
  return [
    HEALTH_DECLARATION,
    `${before} ${terms} (גרסה ${LTR_START}${agreement.agreement_version}${LTR_END}) ${and} ${cancellation} ${after}`,
    ...(agreement.authorizes_payment ? [PAYMENT_DECLARATION] : []),
    `${PHOTO_NOTICE} ${agreement.photo_consent ? PHOTO_ANSWERS.yes : PHOTO_ANSWERS.no}.`,
  ];
}
