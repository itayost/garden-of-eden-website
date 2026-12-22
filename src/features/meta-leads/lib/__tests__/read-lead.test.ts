import { describe, expect, it } from "vitest";
import { birthYearFrom, isTestLead, leadTarget, readMetaLead, type MetaForm, type MetaLead } from "../read-lead";

const NAME = { key: "full_name", type: "FULL_NAME", label: "Full name" };
const PHONE = { key: "phone", type: "PHONE", label: "Phone number" };
const TWO_BRANCHES: MetaForm = {
  id: "1",
  name: "טופס לידים | קריית אתא + חיפה | איזה סניף",
  questions: [
    NAME,
    { ...PHONE, key: "phone_number" },
    {
      key: "branch",
      type: "CUSTOM",
      label: "באיזה סניף נוח לכם להתאמן?",
      options: [
        { key: "kiryat_ata", value: "קריית אתא" },
        { key: "haifa", value: "חיפה" },
      ],
    },
  ],
};
const HAIFA: MetaForm = {
  id: "2",
  name: "טופס 2026",
  questions: [
    {
      key: "relevant",
      type: "CUSTOM",
      label: "המתחם שלנו ממוקם בחיפה. זה רלוונטי עבורכם?",
      options: [
        { key: "כן", value: "כן" },
        { key: "לא", value: "לא" },
      ],
    },
    { key: "year", type: "CUSTOM", label: "מה השנתון של הילד?" },
    NAME,
    PHONE,
  ],
};
const PLAIN: MetaForm = { id: "3", name: "טופס 2026 ללא שאלות", questions: [NAME, PHONE] };

const lead = (answers: Record<string, string>): MetaLead => ({
  id: "100",
  created_time: "2026-12-21T21:35:17+0000",
  field_data: Object.entries(answers).map(([name, value]) => ({ name, values: [value] })),
});

describe("leadTarget", () => {
  it("sends each form where its sheet tab goes", () => {
    expect(leadTarget(TWO_BRANCHES)).toEqual({ tabName: "קרית אתא" });
    expect(leadTarget(PLAIN)).toEqual({ slug: "paid" });
    expect(leadTarget(HAIFA)).toEqual({ slug: "paid" });
    expect(leadTarget({ id: "4", name: "טופס שוערים ללא שאלות", questions: [NAME, PHONE] })).toEqual({ slug: "goalkeepers" });
  });
});

describe("readMetaLead", () => {
  it("reads the branch by its words, not its key", () => {
    const read = readMetaLead(lead({ full_name: "דנה כהן", phone_number: "+972541234567", branch: "kiryat_ata" }), TWO_BRANCHES, 2026);
    expect(read).toEqual({
      name: "דנה כהן",
      phone: "972541234567",
      isFromHaifa: false,
      preferredLocation: "קריית אתא",
      birthYear: null,
      additionalInfo: null,
    });
  });

  it("reads the Haifa and birth year answers", () => {
    const read = readMetaLead(lead({ relevant: "כן", year: "2016", full_name: "דנה", phone: "054-1234567" }), HAIFA, 2026);
    expect(read).toMatchObject({ phone: "972541234567", isFromHaifa: true, preferredLocation: null, birthYear: 2016, additionalInfo: null });
  });

  it("keeps an age range and an unknown question as text", () => {
    const read = readMetaLead(lead({ year: "6-12", full_name: "דנה", phone: "0541234567", team: "מכבי" }), HAIFA, 2026);
    expect(read.birthYear).toBeNull();
    expect(read.additionalInfo).toBe("מה השנתון של הילד?: 6-12\nteam: מכבי");
  });

  it("keeps a lead whose phone cannot be read, with what was typed", () => {
    const read = readMetaLead(lead({ full_name: "דנה", phone: "+123456789" }), PLAIN, 2026);
    expect(read.phone).toBeNull();
    expect(read.additionalInfo).toBe("טלפון כפי שנכתב בטופס: +123456789");
  });

  it("joins a first and last name, and names a lead without one", () => {
    const form: MetaForm = { id: "5", questions: [{ key: "first", type: "FIRST_NAME" }, { key: "last", type: "LAST_NAME" }, PHONE] };
    expect(readMetaLead(lead({ first: "דנה", last: "כהן", phone: "0541234567" }), form, 2026).name).toBe("דנה כהן");
    expect(readMetaLead(lead({ phone: "0541234567" }), form, 2026).name).toBe("ללא שם");
  });
});

describe("birthYearFrom", () => {
  it("takes a year or a lone age, never a range", () => {
    expect(birthYearFrom("2017, 2019", 2026)).toBe(2017);
    expect(birthYearFrom("9", 2026)).toBe(2017);
    expect(birthYearFrom("13-18", 2026)).toBeNull();
    expect(birthYearFrom("1950", 2026)).toBeNull();
  });
});

describe("isTestLead", () => {
  it("knows Meta's test answers", () => {
    expect(isTestLead(lead({ full_name: "<test lead: dummy data for full_name>" }))).toBe(true);
    expect(isTestLead(lead({ full_name: "דנה" }))).toBe(false);
  });
});
