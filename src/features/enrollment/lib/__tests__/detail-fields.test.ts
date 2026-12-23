import { describe, expect, it } from "vitest";
import { enrollmentSchema, type EnrollmentInput } from "@/lib/validations/enrollment";
import { signAgreementSchema } from "@/lib/validations/agreement-sign";
import { ENROLLMENT_DETAILS, SIGN_DETAILS, detailsOf } from "../detail-fields";

/** What the signing screen asks, plus what the page fills in by itself. */
const SIGNING = ["declaresHealthy", "acceptsTerms", "authorizesPayment", "photoConsent", "signatureName"];

describe("the two screens", () => {
  it("cover every field of the online form between them", () => {
    const asked = [...ENROLLMENT_DETAILS, ...SIGNING, "productId", "renewalToken"].sort();
    expect(asked).toEqual(Object.keys(enrollmentSchema.shape).sort());
  });

  it("cover every field of the staff link's form between them", () => {
    const asked = [...SIGN_DETAILS, ...SIGNING, "agreementId", "token"].sort();
    expect(asked).toEqual(Object.keys(signAgreementSchema.shape).sort());
  });
});

describe("detailsOf", () => {
  it("keeps the details and drops the declarations and the signature", () => {
    const kept = detailsOf({
      productId: "p",
      childName: "איתי לוי",
      parentName: "מיכל לוי",
      signatureName: "מיכל לוי",
      acceptsTerms: true,
    } as EnrollmentInput);
    expect(kept).toMatchObject({ childName: "איתי לוי", parentName: "מיכל לוי" });
    expect(kept).not.toHaveProperty("signatureName");
    expect(kept).not.toHaveProperty("acceptsTerms");
    expect(kept).not.toHaveProperty("productId");
  });
});
