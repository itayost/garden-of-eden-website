import { describe, expect, it } from "vitest";
import { getDayTopicSuggestion } from "@/lib/validations/video";
import { dayChips, minutesText, orderProblem, topicForDay, videoDays, videosText } from "../video-days";

const video = (id: string, day_number: number, title: string, day_topic = getDayTopicSuggestion(day_number)) => ({
  id,
  day_number,
  title,
  day_topic,
});

const VIDEOS = [
  video("a", 1, "מתיחת ירך אחורית"),
  video("b", 1, "ייצוב קרסול"),
  video("c", 2, "סקוואט Jump"),
  video("d", 4, "ריצה קלה", "סיבולת"),
];

describe("videoDays", () => {
  it("puts the videos under their day, in the order given, and skips empty days", () => {
    const days = videoDays(VIDEOS, { day: "all", search: "" });
    expect(days.map(({ day, videos }) => [day, videos.map(({ id }) => id)])).toEqual([
      [1, ["a", "b"]],
      [2, ["c"]],
      [4, ["d"]],
    ]);
  });

  it("names a day by the topic most of its videos carry", () => {
    const mixed = [video("a", 1, "א", "כוח"), video("b", 1, "ב", "יציבות"), video("c", 1, "ג", "יציבות")];
    expect(videoDays(mixed, { day: "all", search: "" })[0].topic).toBe("יציבות");
  });

  it("shows one day, and finds by name in any letter case", () => {
    expect(videoDays(VIDEOS, { day: "2", search: "" }).map(({ day }) => day)).toEqual([2]);
    expect(videoDays(VIDEOS, { day: "all", search: " jump " })[0].videos[0].id).toBe("c");
    expect(videoDays(VIDEOS, { day: "1", search: "jump" })).toEqual([]);
  });

  it("keeps a day's name when a search leaves only some of it", () => {
    const mixed = [video("a", 1, "אחד", "כוח"), video("b", 1, "שניים", "יציבות"), video("c", 1, "שלוש", "יציבות")];
    expect(videoDays(mixed, { day: "all", search: "אחד" })[0].topic).toBe("יציבות");
  });
});

describe("dayChips", () => {
  it("counts every day, an empty one too", () => {
    expect(dayChips(VIDEOS)).toEqual([
      { key: "all", label: "הכל", count: 4 },
      { key: "1", label: "יום 1", count: 2 },
      { key: "2", label: "יום 2", count: 1 },
      { key: "3", label: "יום 3", count: 0 },
      { key: "4", label: "יום 4", count: 1 },
      { key: "5", label: "יום 5", count: 0 },
    ]);
  });
});

describe("topicForDay", () => {
  it("follows the day while the topic is empty or the day's own suggestion", () => {
    expect(topicForDay("", 1, 3)).toBe(getDayTopicSuggestion(3));
    expect(topicForDay(getDayTopicSuggestion(1), 1, 3)).toBe(getDayTopicSuggestion(3));
  });
  it("leaves a topic staff wrote", () => {
    expect(topicForDay("יציבות אגן", 1, 3)).toBe("יציבות אגן");
  });
});

describe("orderProblem", () => {
  it("takes the same videos in another order", () => {
    expect(orderProblem(["a", "b", "c"], ["c", "a", "b"])).toBeNull();
  });
  it("refuses a list that is not the day's videos any more", () => {
    expect(orderProblem(["a", "b"], ["a"])).not.toBeNull();
    expect(orderProblem(["a", "b"], ["a", "x"])).not.toBeNull();
    expect(orderProblem(["a", "b"], ["a", "a"])).not.toBeNull();
  });
});

describe("words", () => {
  it("counts in Hebrew", () => {
    expect([videosText(1), videosText(4)]).toEqual(["סרטון אחד", "4 סרטונים"]);
    expect([minutesText(1), minutesText(8)]).toEqual(["דקה אחת", "8 דקות"]);
  });
});
