import { describe, expect, it } from "vitest";
import { videoUrlProblem } from "../video-url";

describe("videoUrlProblem", () => {
  it("takes YouTube and Vimeo links, and no link", () => {
    expect(videoUrlProblem("https://www.youtube.com/watch?v=abc")).toBeNull();
    expect(videoUrlProblem("https://youtu.be/abc")).toBeNull();
    expect(videoUrlProblem("https://vimeo.com/123")).toBeNull();
    expect(videoUrlProblem("  ")).toBeNull();
  });
  it("refuses another site, plain http and a malformed link", () => {
    expect(videoUrlProblem("https://example.com/v.mp4")).toBe("רק קישור של YouTube או Vimeo");
    expect(videoUrlProblem("http://youtube.com/watch?v=abc")).toBe("קישור לא תקין");
    expect(videoUrlProblem("javascript:alert(1)")).toBe("קישור לא תקין");
    expect(videoUrlProblem("youtube.com/watch")).toBe("קישור לא תקין");
    expect(videoUrlProblem("https://user:pw@youtube.com/x")).toBe("קישור לא תקין");
    expect(videoUrlProblem("https://youtube.com:8443/x")).toBe("קישור לא תקין");
    expect(videoUrlProblem(`https://youtu.be/${"a".repeat(500)}`)).toBe("הקישור ארוך מדי");
  });
});
