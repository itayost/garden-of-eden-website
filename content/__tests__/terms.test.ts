import { describe, it, expect } from "vitest";
import { TERMS_SECTIONS, TERMS_VERSION, VALIDITY_LINE } from "../terms-kiryat-ata";
import {
  BRANCH_TERMS,
  PLANS_SECTION_TITLE,
  branchTermsWithCatalog,
  termsFor,
  validityTermsLine,
  withCatalogValidity,
} from "../terms";
import { EMERGENCY_NUMBERS, MEDICAL_EMERGENCY, SAFETY_SECTIONS } from "../safety-protocol";
import { CANCELLATION_POLICY_VERSION, CANCELLATION_SECTIONS } from "../cancellation-policy";

describe("terms content", () => {
  it("has a version string in YYYY-MM form with an optional suffix", () => {
    expect(TERMS_VERSION).toMatch(/^\d{4}-\d{2}(-[a-z]+)?$/);
  });
  it("has sections with titles and at least one item each", () => {
    expect(TERMS_SECTIONS.length).toBeGreaterThan(0);
    for (const section of TERMS_SECTIONS) {
      expect(section.title.length).toBeGreaterThan(0);
      expect(section.items.length).toBeGreaterThan(0);
    }
  });
});

describe("terms per branch", () => {
  const all = Object.values(BRANCH_TERMS);

  it("gives every branch a well-formed version of its own", () => {
    for (const terms of all) expect(terms.version).toMatch(/^\d{4}-\d{2}(-[a-z]+)?$/);
    expect(new Set(all.map((t) => t.version)).size).toBe(all.length);
  });

  it("differs between branches only in the plans section", () => {
    const rest = (key: keyof typeof BRANCH_TERMS) =>
      BRANCH_TERMS[key].sections.filter((s) => s.title !== PLANS_SECTION_TITLE);
    expect(rest("haifa")).toEqual(rest("kiryat_ata"));
    for (const terms of all) expect(terms.sections[0].title).toBe(PLANS_SECTION_TITLE);
  });

  it("keeps קריית אתא on the terms its parents have signed so far", () => {
    expect(termsFor("kiryat_ata")).toEqual(expect.objectContaining({ version: TERMS_VERSION, sections: TERMS_SECTIONS }));
  });

  it("falls back to the קריית אתא terms for a branch without its own", () => {
    expect(termsFor(null)).toBe(BRANCH_TERMS.kiryat_ata);
  });
});

describe("cancellation policy content", () => {
  it("is versioned and states the legal 14-day window and the fee cap", () => {
    expect(CANCELLATION_POLICY_VERSION).toMatch(/^\d{4}-\d{2}(-[a-z]+)?$/);
    const text = CANCELLATION_SECTIONS.flatMap((s) => s.items).join(" ");
    expect(text).toContain("14 ימים");
    expect(text).toContain("5%");
    expect(text).toContain("100 ש\"ח");
    expect(CANCELLATION_SECTIONS.some((s) => s.title === "איך מבטלים")).toBe(true);
  });
});

describe("safety protocol content", () => {
  it("has the seven sections of the PDF and the three emergency numbers", () => {
    // The medical emergency stands apart, first on the screen.
    expect([MEDICAL_EMERGENCY, ...SAFETY_SECTIONS]).toHaveLength(7);
    expect(EMERGENCY_NUMBERS.map((n) => n.number)).toEqual(["101", "100", "102"]);
  });
});

describe("each plan's validity comes from the catalog", () => {
  const catalog = [
    { name_he: "מנוי חודשי", duration_days: 30 },
    { name_he: "כרטיסיית 20 אימונים ", duration_days: 180 },
    { name_he: "כרטיסיית 10 אימונים", duration_days: 98 },
  ];
  const plansOf = (terms: ReturnType<typeof termsFor>) =>
    terms.sections.find((s) => s.title === PLANS_SECTION_TITLE)?.items ?? [];

  it("names no validity of its own in any branch's plans section", () => {
    for (const terms of Object.values(BRANCH_TERMS)) {
      expect(plansOf(terms)).toContain(VALIDITY_LINE);
      expect(plansOf(terms).filter((item) => item !== VALIDITY_LINE).join(" ")).not.toContain("בתוקף");
    }
  });

  it("puts one line per catalog product where the terms name validity", () => {
    const items = plansOf(withCatalogValidity(termsFor("kiryat_ata"), catalog));
    expect(items).not.toContain(VALIDITY_LINE);
    const at = items.indexOf("מנוי חודשי: בתוקף חודש מיום תחילת המסלול.");
    expect(at).toBeGreaterThan(-1);
    expect(items.slice(at, at + 3)).toEqual([
      "מנוי חודשי: בתוקף חודש מיום תחילת המסלול.",
      "כרטיסיית 20 אימונים: בתוקף חצי שנה מיום תחילת המסלול.",
      "כרטיסיית 10 אימונים: בתוקף 14 שבועות מיום תחילת המסלול.",
    ]);
    expect(validityTermsLine({ name_he: "x", duration_days: 120 })).toBe("x: בתוקף 4 חודשים מיום תחילת המסלול.");
  });

  it("keeps the version, the other sections and the stored terms untouched", () => {
    const base = termsFor("haifa");
    const filled = withCatalogValidity(base, catalog);
    expect(filled.version).toBe(base.version);
    expect(filled.sections.slice(1)).toEqual(base.sections.slice(1));
    expect(plansOf(base)).toContain(VALIDITY_LINE);
  });

  it("keeps the general line when the catalog is empty", () => {
    expect(withCatalogValidity(termsFor("kiryat_ata"), [])).toBe(termsFor("kiryat_ata"));
    expect(branchTermsWithCatalog(null, catalog).version).toBe(TERMS_VERSION);
  });
});
