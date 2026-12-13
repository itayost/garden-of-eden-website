import { describe, expect, test } from "vitest";
import { missedYouLink } from "../missed-you-link";

describe("missedYouLink", () => {
  test("an online-only Trainee goes to the workouts", () => {
    expect(missedYouLink({ canBook: false, onlineOnly: true })).toEqual({ href: "/dashboard/workout", label: "לאימונים שלי" });
  });

  test("a Trainee who books goes to the booking page", () => {
    expect(missedYouLink({ canBook: true, onlineOnly: false })).toEqual({ href: "/dashboard/schedule", label: "לקביעת אימון" });
  });

  test("anyone else gets no button", () => {
    expect(missedYouLink({ canBook: false, onlineOnly: false })).toBeNull();
  });
});
