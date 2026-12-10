import type { PlayerPosition } from "@/types/player-stats";
import type { IntakeAnswers } from "./types";

/**
 * What the intake writes to the places that already hold it (owner,
 * 2026-12-10: asked once, stored once), so no other form asks it again.
 * Built here, pure; submit_online_intake applies it in the same transaction
 * as the intake row: the profile fields only where the profile is empty, the
 * nutrition form only when the trainee has none, the next game only when
 * none is declared. Height and weight go to the nutrition form, never to
 * nutrition_measurements: every reader of that table takes a row as measured
 * by staff (the weekly report's body block among them).
 */
export interface IntakeWrites {
  readonly profile: {
    readonly birthdate: string | null;
    readonly club: string | null;
    readonly position: PlayerPosition | null;
  };
  readonly nutrition: {
    readonly height: number | null;
    readonly weight: number | null;
    /** Unknown: what the trainee does not eat mixes allergies with diet, so it goes to the comments. */
    readonly allergies: null;
    readonly additional_comments: string | null;
    readonly chronic_conditions: boolean;
    readonly conditions_details: string | null;
    readonly medications: "yes" | "no";
    readonly medications_list: string | null;
    readonly previous_counseling: boolean;
  };
  readonly nextGame: { readonly game_date: string; readonly opponent: string } | null;
}

/** The intake's positions that name one profile position; a side-less "מגן" or "כנף" names none. */
const PROFILE_POSITION: Readonly<Record<string, PlayerPosition>> = {
  GK: "GK",
  CB: "CB",
  CDM: "CDM",
  CM: "CM",
  CAM: "CAM",
  ST: "ST",
};

const RESTRICTIONS_PREFIX = "משאלון הקליטה, מה לא אוכל: ";

const text = (answers: IntakeAnswers, id: string): string | null => {
  const value = answers[id];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
};
const num = (answers: IntakeAnswers, id: string): number | null => {
  const value = answers[id];
  return typeof value === "number" ? value : null;
};

export function intakeWrites(answers: IntakeAnswers, today: string): IntakeWrites {
  const height = num(answers, "height_cm");
  const weight = num(answers, "weight_kg");
  const restrictions = text(answers, "food_restrictions");
  const position = typeof answers.position === "string" ? (PROFILE_POSITION[answers.position] ?? null) : null;
  const gameDate = text(answers, "next_game_date");
  const opponent = text(answers, "next_game_opponent");
  // One details text answers every health "yes" (surgeries too); it goes only
  // with a chronic condition, and the medication list is left to the dietitian.
  const details = text(answers, "h_details");
  return {
    profile: { birthdate: text(answers, "birthdate"), club: text(answers, "team_name"), position },
    nutrition: {
      height,
      weight,
      allergies: null,
      additional_comments: restrictions === null ? null : `${RESTRICTIONS_PREFIX}${restrictions}`,
      chronic_conditions: answers.h_chronic === "yes",
      conditions_details: answers.h_chronic === "yes" ? details : null,
      medications: answers.h_meds === "yes" ? "yes" : "no",
      medications_list: null,
      previous_counseling: answers.has_dietitian === "yes",
    },
    nextGame: gameDate !== null && gameDate >= today && opponent !== null ? { game_date: gameDate, opponent } : null,
  };
}
