"use client";

import { useId, useState } from "react";
import { ChevronLeft, ClipboardList } from "lucide-react";

import { CardIcon, HomeCard } from "@/components/dashboard/home-card";
import { shortDate } from "@/lib/utils/iso-date";
import { questionCountLabel } from "../../lib/format";
import type { OfferableSurvey } from "../../lib/types";
import { recordSeen } from "./record-seen";
import { SurveyPopup } from "./SurveyPopup";

function detailsLine(survey: OfferableSurvey): string {
  const count = questionCountLabel(survey.questions.length);
  return survey.closesOn === null ? count : `${count} · נסגר ב-${shortDate(survey.closesOn)}`;
}

function SurveyRow({
  survey,
  onAnswer,
}: {
  survey: OfferableSurvey;
  onAnswer: (survey: OfferableSurvey) => void;
}) {
  return (
    <li className="flex min-h-14 items-center gap-3 rounded-xl bg-paper p-3">
      <div className="min-w-0">
        <p className="text-sm font-bold">{survey.title}</p>
        <p className="text-xs text-muted-foreground">{detailsLine(survey)}</p>
      </div>
      <button
        type="button"
        aria-label={`לענות על הסקר: ${survey.title}`}
        onClick={() => onAnswer(survey)}
        className="ms-auto flex h-11 flex-none items-center gap-1 rounded-xl bg-brand-lime px-3.5 text-sm font-bold text-forest transition-colors hover:bg-brand-lime-hover active:scale-[0.98]"
      >
        לענות
        <ChevronLeft className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}

/**
 * The dashboard's list of open Surveys the Trainee has not answered, so a
 * "later" at the popup is never a way to lose one. A light card like the rest
 * of the home; the lime answer button leads to the popup. Renders nothing for
 * an empty list.
 *
 * The Survey being answered is kept in state: once it is sent the page refreshes
 * and the list loses it, but the thank-you must stay on screen until it is closed.
 */
export function OpenSurveysCard({
  surveys,
  firstName,
}: {
  surveys: OfferableSurvey[];
  firstName: string;
}) {
  const headingId = useId();
  const [active, setActive] = useState<OfferableSurvey | null>(null);
  const [open, setOpen] = useState(false);

  const answer = (survey: OfferableSurvey) => {
    setActive(survey);
    setOpen(true);
    recordSeen(survey.id);
  };

  return (
    <>
      {surveys.length > 0 && (
        <HomeCard role="region" aria-labelledby={headingId}>
          <div className="flex items-center gap-3">
            <CardIcon icon={ClipboardList} />
            <h2 id={headingId} className="flex flex-1 items-center gap-2 text-base font-bold">
              סקרים מחכים לך
              <span className="min-w-[22px] rounded-full bg-brand-lime px-[7px] text-center text-xs leading-[22px] tabular-nums text-forest">
                {surveys.length}
              </span>
            </h2>
          </div>
          <ul className="space-y-2">
            {surveys.map((survey) => (
              <SurveyRow key={survey.id} survey={survey} onAnswer={answer} />
            ))}
          </ul>
        </HomeCard>
      )}
      {active !== null && (
        <SurveyPopup
          key={active.id}
          survey={active}
          firstName={firstName}
          mode="live"
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}
