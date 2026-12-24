import { describe, expect, it } from "vitest";
import { LEAD_UNASSIGNED_VALUE, type Lead } from "@/types/leads";
import { NO_CALLBACK } from "../callback";
import {
  countByStatus,
  filterLeads,
  LEAD_FILTER_ALL,
  leadAbout,
  leadAmount,
  leadTabStats,
  type LeadFilters,
} from "../lead-list";

const lead = (over: Partial<Lead>): Lead => ({
  id: "1",
  phone: "972501234567",
  name: "דנה כהן",
  is_from_haifa: false,
  status: "new",
  source: "paid",
  note: null,
  payment: null,
  months: null,
  total_payment: null,
  flow_age_group: null,
  flow_team: null,
  flow_frequency: null,
  club: null,
  birth_year: null,
  additional_info: null,
  preferred_location: null,
  assigned_trainer_id: null,
  tab_id: "t",
  ...NO_CALLBACK,
  created_at: "2026-12-22T10:00:00Z",
  updated_at: "2026-12-22T10:00:00Z",
  ...over,
});

const NONE: LeadFilters = {
  search: "",
  haifa: false,
  team: LEAD_FILTER_ALL,
  flow: LEAD_FILTER_ALL,
  trainer: LEAD_FILTER_ALL,
};

const LEADS = [
  lead({ id: "a", assigned_trainer_id: "t1", flow_age_group: "age_7_12", flow_team: "team_other" }),
  lead({ id: "b", name: "Noa", phone: null, is_from_haifa: true }),
  lead({ id: "c", name: "רון", phone: "972529999999", status: "closed", total_payment: 2550 }),
];

const ids = (filters: Partial<LeadFilters>) => filterLeads(LEADS, { ...NONE, ...filters }).map(({ id }) => id);

describe("filterLeads", () => {
  it("lets everyone through with no filter", () => {
    expect(ids({})).toEqual(["a", "b", "c"]);
  });

  it("finds by name, any case, and by a local phone number", () => {
    expect(ids({ search: "noa" })).toEqual(["b"]);
    expect(ids({ search: "050-1234567" })).toEqual(["a"]);
    expect(ids({ search: " רון " })).toEqual(["c"]);
  });

  it("does not match a lead with no phone to a number", () => {
    expect(ids({ search: "052" })).toEqual(["c"]);
  });

  it("narrows by Haifa, team, questionnaire and trainer", () => {
    expect(ids({ haifa: true })).toEqual(["b"]);
    expect(ids({ team: "team_other" })).toEqual(["a"]);
    expect(ids({ flow: "complete" })).toEqual(["a"]);
    expect(ids({ flow: "pending" })).toEqual(["b", "c"]);
    expect(ids({ trainer: "t1" })).toEqual(["a"]);
    expect(ids({ trainer: LEAD_UNASSIGNED_VALUE })).toEqual(["b", "c"]);
  });
});

describe("countByStatus", () => {
  it("counts every status, zero included", () => {
    expect(countByStatus(LEADS)).toEqual({ new: 2, callback: 0, in_progress: 0, closed: 1, disqualified: 0 });
  });
});

describe("leadTabStats", () => {
  it("counts the week from Sunday by the Israel day", () => {
    const at = (created_at: string) => lead({ created_at });
    // 22:30 UTC on Saturday is already Sunday in Israel.
    const leads = [at("2026-12-19T22:30:00Z"), at("2026-12-19T20:00:00Z"), at("2026-12-23T08:00:00Z")];
    expect(leadTabStats(leads, "2026-12-23").newThisWeek).toBe(2);
  });

  it("gives the conversion and the revenue", () => {
    expect(leadTabStats(LEADS, "2026-12-23")).toMatchObject({ conversion: 33.33, revenue: 2550 });
  });

  it("is all zeros for an empty tab", () => {
    expect(leadTabStats([], "2026-12-23")).toEqual({ newThisWeek: 0, conversion: 0, revenue: 0 });
  });
});

describe("leadAbout and leadAmount", () => {
  it("names the club and the birth year, whichever there is", () => {
    expect(leadAbout({ club: "מכבי חיפה", birth_year: 2014 })).toBe("מכבי חיפה · 2014");
    expect(leadAbout({ club: "", birth_year: 2014 })).toBe("בלי מועדון · 2014");
    expect(leadAbout({ club: null, birth_year: null })).toBe("בלי מועדון");
  });

  it("prefers the whole deal to the monthly payment", () => {
    expect(leadAmount({ payment: 500, total_payment: 1500 })).toBe(1500);
    expect(leadAmount({ payment: 500, total_payment: null })).toBe(500);
    expect(leadAmount({ payment: 0, total_payment: null })).toBeNull();
  });
});
