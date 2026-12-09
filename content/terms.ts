import type { LandingBranchKey } from "@/lib/branches/landing-branches";
import { HAIFA_TERMS_SECTIONS, HAIFA_TERMS_VERSION } from "./terms-haifa";
import { validityLabel } from "@/lib/plans/validity";
import type { PlanProduct } from "@/types/plans";
import { TERMS_SECTIONS, TERMS_VERSION, VALIDITY_LINE, type TermsSection } from "./terms-kiryat-ata";

/** The one section that differs between branches: what each one sells. */
export const PLANS_SECTION_TITLE = "המסלולים";

export interface BranchTerms {
  /** Stored on every agreement signed on these terms. */
  version: string;
  title: string;
  sections: readonly TermsSection[];
}

/** The terms a parent signs, per branch. */
export const BRANCH_TERMS: Record<LandingBranchKey, BranchTerms> = {
  haifa: { version: HAIFA_TERMS_VERSION, title: "תקנון סניף חיפה", sections: HAIFA_TERMS_SECTIONS },
  kiryat_ata: { version: TERMS_VERSION, title: "תקנון סניף קריית אתא", sections: TERMS_SECTIONS },
};

/**
 * A branch's terms. A branch with no landing page signs the קריית אתא terms,
 * the ones every agreement used before Haifa had its own.
 */
export function termsFor(key: LandingBranchKey | null | undefined): BranchTerms {
  return key ? BRANCH_TERMS[key] : BRANCH_TERMS.kiryat_ata;
}

/** What the terms need of a catalog product to name its validity. */
export type ValidityProduct = Pick<PlanProduct, "name_he" | "duration_days">;

/** One catalog product's validity, as the terms state it. */
export function validityTermsLine(product: ValidityProduct): string {
  return `${product.name_he.trim()}: בתוקף ${validityLabel(product.duration_days)} מיום תחילת המסלול.`;
}

/**
 * The terms with each plan's validity read from the branch's catalog (its
 * active products, in display order), in place of VALIDITY_LINE. With no
 * catalog (a failed read, or nothing on sale) the terms keep VALIDITY_LINE.
 */
export function withCatalogValidity(terms: BranchTerms, catalog: readonly ValidityProduct[]): BranchTerms {
  if (catalog.length === 0) return terms;
  const lines = catalog.map(validityTermsLine);
  return {
    ...terms,
    sections: terms.sections.map((section) =>
      section.title === PLANS_SECTION_TITLE
        ? { ...section, items: section.items.flatMap((item) => (item === VALIDITY_LINE ? lines : [item])) }
        : section,
    ),
  };
}

/** A branch's terms as a parent reads them: termsFor() with the catalog's validity. */
export function branchTermsWithCatalog(
  key: LandingBranchKey | null | undefined,
  catalog: readonly ValidityProduct[],
): BranchTerms {
  return withCatalogValidity(termsFor(key), catalog);
}
