import { describe, expect, it } from "vitest";
import {
  ARRIVAL_COOKIE,
  arrivalCookie,
  clearedArrivalCookie,
  fillDigits,
  playsArrival,
  stepForPath,
} from "./flow";

describe("stepForPath", () => {
  it("maps the two sign-in addresses to their steps", () => {
    expect(stepForPath("/auth/login")).toBe("phone");
    expect(stepForPath("/auth/verify")).toBe("code");
    expect(stepForPath("/auth/verify/")).toBe("code");
    expect(stepForPath("/something")).toBe("phone");
  });
});

describe("fillDigits", () => {
  const empty = ["", "", "", "", "", ""];

  it("types one digit and moves on", () => {
    expect(fillDigits(empty, 0, "4")).toEqual({ digits: ["4", "", "", "", "", ""], focus: 1 });
  });

  it("spreads a pasted code from the box it lands in", () => {
    expect(fillDigits(empty, 0, "123456")).toEqual({ digits: ["1", "2", "3", "4", "5", "6"], focus: 5 });
    expect(fillDigits(empty, 2, "98")).toEqual({ digits: ["", "", "9", "8", "", ""], focus: 4 });
  });

  it("drops what is not a digit and what does not fit", () => {
    expect(fillDigits(empty, 4, "1-2 3")).toEqual({ digits: ["", "", "", "", "1", "2"], focus: 5 });
  });

  it("clears a box when its digit is deleted and stays there", () => {
    const filled = ["1", "2", "3", "", "", ""];
    expect(fillDigits(filled, 2, "")).toEqual({ digits: ["1", "2", "", "", "", ""], focus: 2 });
  });

  it("never changes the array it was given", () => {
    const digits = ["", "", "", "", "", ""];
    fillDigits(digits, 0, "5");
    expect(digits).toEqual(empty);
  });
});

describe("arrival", () => {
  it("plays only on the way into the trainee area", () => {
    expect(playsArrival("/dashboard")).toBe(true);
    expect(playsArrival("/dashboard/schedule")).toBe(true);
    expect(playsArrival("/admin")).toBe(false);
    expect(playsArrival("/dashboardx")).toBe(false);
  });

  it("sets a short-lived cookie and clears it", () => {
    expect(arrivalCookie()).toBe(`${ARRIVAL_COOKIE}=1; Max-Age=30; Path=/; SameSite=Lax`);
    expect(clearedArrivalCookie()).toBe(`${ARRIVAL_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`);
  });
});
