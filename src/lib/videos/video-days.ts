/**
 * The home exercise videos by training day: how the staff list groups, counts
 * and searches them. Pure, so the rules are tested without a screen.
 */
import { countBy } from "@/lib/utils/collections";
import { getDayTopicSuggestion } from "@/lib/validations/video";

export const VIDEO_DAYS = [1, 2, 3, 4, 5] as const;

export type DayFilter = "all" | `${(typeof VIDEO_DAYS)[number]}`;

interface DayVideo {
  id: string;
  title: string;
  day_number: number;
  day_topic: string;
}

export interface VideoDay<V> {
  day: number;
  /** The topic most of the day's videos carry; a video with another says so on its row. */
  topic: string;
  videos: V[];
}

/** The topic with the most videos, the first of them on a tie. */
function commonTopic(videos: readonly DayVideo[]): string {
  const counts = [...countBy(videos.map((video) => video.day_topic))];
  return counts.reduce((best, entry) => (entry[1] > best[1] ? entry : best), ["", 0] as [string, number])[0];
}

/** The days that have something to show, each with its videos in the order given. */
export function videoDays<V extends DayVideo>(
  videos: readonly V[],
  { day, search }: { day: DayFilter; search: string },
): VideoDay<V>[] {
  const term = search.trim().toLowerCase();
  return VIDEO_DAYS.filter((number) => day === "all" || String(number) === day)
    .map((number) => {
      const ofDay = videos.filter((video) => video.day_number === number);
      return {
        day: number,
        topic: commonTopic(ofDay),
        videos: term ? ofDay.filter((video) => video.title.toLowerCase().includes(term)) : ofDay,
      };
    })
    .filter((entry) => entry.videos.length > 0);
}

/** The day filter with its counts, over every video. */
export function dayChips(videos: readonly DayVideo[]): { key: DayFilter; label: string; count: number }[] {
  return [
    { key: "all", label: "הכל", count: videos.length },
    ...VIDEO_DAYS.map((day) => ({
      key: String(day) as DayFilter,
      label: `יום ${day}`,
      count: videos.filter((video) => video.day_number === day).length,
    })),
  ];
}

/** The topic after the day changed: the new day's suggestion, unless staff wrote their own. */
export function topicForDay(topic: string, from: number, to: number): string {
  const untouched = topic.trim() === "" || topic === getDayTopicSuggestion(from);
  return untouched ? getDayTopicSuggestion(to) : topic;
}

/** Null when `next` is exactly the day's videos in some order. */
export function orderProblem(current: readonly string[], next: readonly string[]): string | null {
  const known = new Set(current);
  const same = next.length === current.length && new Set(next).size === next.length && next.every((id) => known.has(id));
  return same ? null : "הסרטונים של היום השתנו, רעננו את הדף";
}

export const videosText = (count: number) => (count === 1 ? "סרטון אחד" : `${count} סרטונים`);

export const minutesText = (minutes: number) => (minutes === 1 ? "דקה אחת" : `${minutes} דקות`);
