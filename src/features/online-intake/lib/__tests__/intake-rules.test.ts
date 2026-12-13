import { describe, expect, it } from "vitest";
import { ONLINE_INTAKE } from "../../../../../content/online-intake";
import { allQuestions, cleanAnswer, isAsked, missingAnswers, parseAnswers, plausibleBirthdate } from "../answers";
import { doctorReasons, needsDoctorClearance } from "../doctor";
import { intakeWrites } from "../writes";
import { signatureProblem } from "../signature";
import { mayMarkClearance } from "../status";
import { answerLines } from "../format";
import type { IntakeAnswers, IntakeQuestion, WeekDay } from "../types";

const question = (id: string): IntakeQuestion => {
  const found = allQuestions(ONLINE_INTAKE).find((q) => q.id === id);
  if (!found) throw new Error(`no question ${id}`);
  return found;
};

const emptyWeek: WeekDay[] = Array.from({ length: 7 }, () => ({ what: "", minutes: null, intensity: null }));
const week: WeekDay[] = emptyWeek.map((day, i) => (i === 1 ? { what: "practice", minutes: 90, intensity: 6 } : day));

/** Every required answer, the smallest form a player can send. */
const complete: IntakeAnswers = {
  birthdate: "2010-03-01",
  city: "חיפה",
  height_cm: 170,
  weight_kg: 60,
  strong_foot: "right",
  team_level: "youth",
  position: "CM",
  team_week: week,
  two_games: "no",
  playing_time: "starter",
  season_phase: "in_season",
  gym_years: "lt1",
  h_heart: "no",
  h_chest: "no",
  h_faint: "no",
  h_family: "no",
  h_chronic: "no",
  h_meds: "no",
  h_surgery: "no",
  pain_now: "no",
  goals_top3: ["first_steps", "jump", "endurance"],
  self_rating: Object.fromEntries(
    ["acceleration", "top_speed", "agility", "aerial", "duels", "endurance", "repeat_sprint", "flexibility", "balance", "kick_power"].map(
      (row) => [row, { score: 5, note: "" }],
    ),
  ),
  sleep_hours: 8,
  sleep_quality: 7,
  meals_per_day: 4,
  has_dietitian: "no",
  stress: 3,
  motivation: 9,
  sessions_per_week: "2",
  session_length: "45",
  train_where: ["home"],
  contact_channel: ["whatsapp"],
  update_rhythm: "weekly",
  film_ok: "yes",
  report_ok: "yes",
  feedback_style: "short",
};

const ctx = { hasBirthdate: false, today: "2026-12-10" };
const without = (answers: IntakeAnswers, ...keys: string[]): IntakeAnswers =>
  Object.fromEntries(Object.entries(answers).filter(([k]) => !keys.includes(k)));

describe("the content", () => {
  it("has unique question ids", () => {
    const ids = allQuestions(ONLINE_INTAKE).map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("names only real questions and options in showIf", () => {
    const questions = allQuestions(ONLINE_INTAKE);
    for (const q of questions.filter((q) => q.showIf)) {
      const target = questions.find((t) => t.id === q.showIf!.question);
      expect(target, q.id).toBeDefined();
      const values = target && "options" in target ? target.options.map((o) => o.value) : ["yes", "no"];
      for (const value of q.showIf!.anyOf) expect(values, q.id).toContain(value);
    }
  });
});

describe("parseAnswers", () => {
  it("accepts a complete intake", () => {
    expect(parseAnswers(ONLINE_INTAKE, complete, ctx)).toEqual({ answers: complete });
  });
  it("names the first missing answer", () => {
    expect(parseAnswers(ONLINE_INTAKE, without(complete, "city"), ctx)).toEqual({
      problem: { questionId: "city", message: "צריך לענות על השאלה" },
    });
  });
  it("does not ask the birth date the profile already has", () => {
    expect("answers" in parseAnswers(ONLINE_INTAKE, without(complete, "birthdate"), { ...ctx, hasBirthdate: true })).toBe(true);
    const result = parseAnswers(ONLINE_INTAKE, complete, { ...ctx, hasBirthdate: true });
    expect("answers" in result && result.answers.birthdate).toBeUndefined();
  });
  it("refuses a birth date no player could have", () => {
    for (const birthdate of ["2027-01-01", "2024-01-01", "1950-01-01"]) {
      expect(parseAnswers(ONLINE_INTAKE, { ...complete, birthdate }, ctx)).toEqual({
        problem: { questionId: "birthdate", message: "תאריך הלידה לא נראה נכון" },
      });
    }
  });
  it("refuses a day the calendar does not have", () => {
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, birthdate: "2010-02-31" }, ctx)).toMatchObject({
      problem: { questionId: "birthdate", message: "התשובה לא תקינה" },
    });
  });
  it("takes only the listed activities in the team week", () => {
    const typed = week.map((day, i) => (i === 1 ? { ...day, what: "משהו אחר" } : day));
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, team_week: typed }, ctx)).toMatchObject({
      problem: { questionId: "team_week", message: "התשובה לא תקינה" },
    });
  });
  it("refuses an answer outside its question", () => {
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, strong_foot: "middle" }, ctx)).toMatchObject({
      problem: { questionId: "strong_foot" },
    });
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, height_cm: 900 }, ctx)).toMatchObject({
      problem: { questionId: "height_cm" },
    });
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, city: "א".repeat(201) }, ctx)).toMatchObject({
      problem: { questionId: "city" },
    });
  });
  it("drops unknown keys and answers to questions an earlier answer hid", () => {
    const result = parseAnswers(ONLINE_INTAKE, { ...complete, hacker: "x", pain_level: 8 }, ctx);
    expect(result).toEqual({ answers: complete });
  });
  it("asks the follow-ups of a yes", () => {
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, pain_now: "yes" }, ctx)).toMatchObject({
      problem: { questionId: "pain_where" },
    });
  });
  it("wants three ranked goals and a score on every rate row", () => {
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, goals_top3: ["jump"] }, ctx)).toMatchObject({
      problem: { questionId: "goals_top3", message: "צריך לבחור 3 מטרות לפי הסדר" },
    });
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, goals_top3: ["jump", "jump", "agility"] }, ctx)).toMatchObject({
      problem: { questionId: "goals_top3" },
    });
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, self_rating: {} }, ctx)).toMatchObject({
      problem: { questionId: "self_rating", message: "צריך לתת ציון בכל שורה" },
    });
  });
  it("wants a week with at least one day filled", () => {
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, team_week: emptyWeek }, ctx)).toMatchObject({
      problem: { questionId: "team_week" },
    });
    expect(parseAnswers(ONLINE_INTAKE, { ...complete, team_week: week.slice(0, 6) }, ctx)).toMatchObject({
      problem: { questionId: "team_week", message: "התשובה לא תקינה" },
    });
  });
});

describe("cleanAnswer", () => {
  it("keeps injury rows with something in them, at most 10", () => {
    const row = { what: "נקע בקרסול", side: "ימין", when: "2025", timeOut: "3 שבועות", treatment: "רגיל", fullyBack: "כן" };
    const blank = { what: "", side: "", when: "", timeOut: "", treatment: "", fullyBack: "" };
    const sideOnly = { ...blank, side: "שמאל" };
    expect(cleanAnswer(question("injury_list"), [row, blank, sideOnly])).toEqual([row, sideOnly]);
    expect(cleanAnswer(question("injury_list"), [...Array.from({ length: 10 }, () => row), blank])).toHaveLength(10);
    expect(cleanAnswer(question("injury_list"), Array.from({ length: 11 }, () => row))).toBeNull();
  });
  it("takes a whole scale step only", () => {
    expect(cleanAnswer(question("stress"), 4)).toBe(4);
    expect(cleanAnswer(question("stress"), 4.5)).toBeNull();
    expect(cleanAnswer(question("stress"), 11)).toBeNull();
  });
});

describe("isAsked and missingAnswers", () => {
  it("asks the league only of a senior player", () => {
    expect(isAsked(question("team_league"), { team_level: "senior" }, ctx)).toBe(true);
    expect(isAsked(question("team_league"), { team_level: "youth" }, ctx)).toBe(false);
  });
  it("checks one step's questions", () => {
    const step = ONLINE_INTAKE.steps[0].sections.flatMap((s) => s.questions);
    expect(missingAnswers(step, complete, ctx)).toEqual([]);
    expect(missingAnswers(step, {}, ctx).map((p) => p.questionId)).toContain("city");
  });
});

describe("doctorReasons", () => {
  it("needs none for a healthy player", () => {
    expect(needsDoctorClearance(complete)).toBe(false);
  });
  it("needs a doctor on any of the first four health questions", () => {
    for (const id of ["h_heart", "h_chest", "h_faint", "h_family"]) {
      expect(needsDoctorClearance({ ...complete, [id]: "yes" }), id).toBe(true);
    }
    expect(needsDoctorClearance({ ...complete, h_chronic: "yes", h_meds: "yes", h_surgery: "yes" })).toBe(false);
  });
  it("needs a doctor for night pain, swelling or pain never diagnosed", () => {
    expect(doctorReasons({ ...complete, pain_now: "yes", pain_night_swelling: "yes", pain_diagnosed: "yes" })).toEqual([
      "כאב בלילה או נפיחות",
    ]);
    expect(doctorReasons({ ...complete, pain_now: "yes", pain_night_swelling: "no", pain_diagnosed: "no" })).toEqual([
      "כאב שלא אובחן",
    ]);
  });
  it("needs a doctor for a return from injury without clearance", () => {
    expect(needsDoctorClearance({ ...complete, season_phase: "returning", rehab_cleared: "no" })).toBe(true);
    expect(needsDoctorClearance({ ...complete, season_phase: "returning", rehab_cleared: "yes" })).toBe(false);
  });
});

describe("intakeWrites", () => {
  const today = "2026-12-10";
  it("fills the profile and the nutrition form, and no measurement", () => {
    const writes = intakeWrites({ ...complete, team_name: "מכבי חיפה", body_fat: 12 }, today);
    expect(writes.profile).toEqual({ birthdate: "2010-03-01", club: "מכבי חיפה", position: "CM" });
    expect(writes).not.toHaveProperty("measurement");
    expect(writes.nutrition).toMatchObject({ height: 170, weight: 60, allergies: null, medications: "no" });
  });
  it("names no profile position for a side-less fullback or winger", () => {
    expect(intakeWrites({ ...complete, position: "FB" }, today).profile.position).toBeNull();
    expect(intakeWrites({ ...complete, position: "W" }, today).profile.position).toBeNull();
  });
  it("carries the health details to chronic conditions only on a yes, never to the medication list", () => {
    const writes = intakeWrites({ ...complete, h_chronic: "yes", h_meds: "yes", h_details: "אסתמה, משאף" }, today);
    expect(writes.nutrition).toMatchObject({
      chronic_conditions: true,
      conditions_details: "אסתמה, משאף",
      medications: "yes",
      medications_list: null,
    });
    expect(intakeWrites({ ...complete, h_details: "שום דבר" }, today).nutrition.conditions_details).toBeNull();
  });
  it("records food restrictions as a comment, not as an allergy", () => {
    expect(intakeWrites({ ...complete, food_restrictions: "צמחוני" }, today).nutrition).toMatchObject({
      allergies: null,
      additional_comments: "משאלון הקליטה, מה לא אוכל: צמחוני",
    });
  });
  it("declares the next game only with a date ahead and an opponent", () => {
    const game = { next_game_date: "2026-12-20", next_game_opponent: "הפועל" };
    expect(intakeWrites({ ...complete, ...game }, today).nextGame).toEqual({ game_date: "2026-12-20", opponent: "הפועל" });
    expect(intakeWrites({ ...complete, ...game, next_game_date: "2026-12-01" }, today).nextGame).toBeNull();
    expect(intakeWrites({ ...complete, next_game_date: "2026-12-20" }, today).nextGame).toBeNull();
  });
});

describe("plausibleBirthdate", () => {
  it("takes ages 5 to 60", () => {
    expect(plausibleBirthdate("2021-12-10", "2026-12-10")).toBe(true);
    expect(plausibleBirthdate("2021-12-11", "2026-12-10")).toBe(false);
    expect(plausibleBirthdate("1965-12-11", "2026-12-10")).toBe(true);
    expect(plausibleBirthdate("1965-12-10", "2026-12-10")).toBe(false);
  });
});

describe("mayMarkClearance", () => {
  it("lets an admin, or staff of the trainee's online branch", () => {
    expect(mayMarkClearance("admin", [], [])).toBe(true);
    expect(mayMarkClearance("trainer", ["online"], ["online"])).toBe(true);
    expect(mayMarkClearance("trainer", ["kiryat"], ["online"])).toBe(false);
    expect(mayMarkClearance("trainer", ["kiryat"], [])).toBe(false);
  });
});

describe("signatureProblem", () => {
  const today = "2026-12-10";
  it("wants the player's name", () => {
    expect(signatureProblem({ playerName: " ", parentName: "" }, "2000-01-01", today)).toBe("צריך להקליד את השם המלא של השחקן");
    expect(signatureProblem({ playerName: "דני כהן", parentName: "" }, "2000-01-01", today)).toBeNull();    expect(signatureProblem({ playerName: "דני\nכהן", parentName: "" }, "2000-01-01", today)).toBe("שם בשורה אחת");
  });
  it("wants a parent under 18 or with no birth date", () => {
    expect(signatureProblem({ playerName: "דני כהן", parentName: "" }, "2010-01-01", today)).toBe("צריך להקליד את השם המלא של ההורה");
    expect(signatureProblem({ playerName: "דני כהן", parentName: "" }, null, today)).not.toBeNull();
    expect(signatureProblem({ playerName: "דני כהן", parentName: "רונית כהן" }, "2010-01-01", today)).toBeNull();
  });
});

describe("answerLines", () => {
  it("names options by their labels", () => {
    expect(answerLines(question("strong_foot"), "left")).toEqual(["שמאל"]);
    expect(answerLines(question("h_heart"), "yes")).toEqual(["כן"]);
    expect(answerLines(question("goals_top3"), ["jump", "agility"])).toEqual(["1. לקפוץ גבוה יותר, להיות פיצוץ", "2. שינויי כיוון וזריזות"]);
  });
  it("lists only the filled days of the week", () => {
    expect(answerLines(question("team_week"), week)).toEqual(["שני: אימון · 90 דק׳ · עצימות 6"]);
  });
  it("shows nothing for no answer", () => {
    expect(answerLines(question("city"), undefined)).toEqual([]);
    expect(answerLines(question("gym_lifts"), [])).toEqual([]);
  });
  it("adds the unit to a number", () => {
    expect(answerLines(question("height_cm"), 170)).toEqual(["170 ס״מ"]);
  });
  it("shows text as written and a date as a day", () => {
    expect(answerLines(question("city"), "חיפה")).toEqual(["חיפה"]);
    expect(answerLines(question("h_details"), "אסתמה קלה")).toEqual(["אסתמה קלה"]);
    expect(answerLines(question("birthdate"), "2011-03-01")).toEqual(["01.03.2011"]);
  });
});
