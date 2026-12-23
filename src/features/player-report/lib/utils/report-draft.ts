import type { ReportData } from "../../types";

export interface BulletItem {
  readonly id: string;
  readonly text: string;
}

/** What staff write on the page: the summary and the three lists. */
export interface ReportDraft {
  readonly summary: string;
  readonly strengths: readonly BulletItem[];
  readonly weaknesses: readonly BulletItem[];
  readonly socialSkills: readonly BulletItem[];
}

export type BulletList = Exclude<keyof ReportDraft, "summary">;

/** The text the page starts from: the saved summary, else the sent Weekly reports, and the coaches' notes. */
export function draftOf(data: Pick<ReportData, "latestSummary" | "weeklySummary" | BulletList>): ReportDraft {
  const bullets = (items: readonly BulletItem[]) => items.map(({ id, text }) => ({ id, text }));
  return {
    summary: data.latestSummary?.summary ?? data.weeklySummary,
    strengths: bullets(data.strengths),
    weaknesses: bullets(data.weaknesses),
    socialSkills: bullets(data.socialSkills),
  };
}

const textOf = (draft: ReportDraft) =>
  JSON.stringify([draft.summary, ...[draft.strengths, draft.weaknesses, draft.socialSkills].map((list) => list.map((item) => item.text))]);

/** Whether a reload would erase something staff wrote since `kept`: the text loaded, saved or already in a file. */
export const wouldLose = (draft: ReportDraft, kept: ReportDraft) => textOf(draft) !== textOf(kept);
