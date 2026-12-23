import { SURVEY_STATE_HE } from "../../lib/state";
import type { SurveyState } from "../../lib/types";

/** Where a Survey stands, beside its title in the editor. */
export function SurveyStateBadge({ state }: { state: SurveyState }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-chip px-2.5 py-1 text-[13px] font-semibold leading-none">
      {SURVEY_STATE_HE[state]}
    </span>
  );
}
