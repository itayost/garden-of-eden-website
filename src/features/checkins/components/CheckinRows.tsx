"use client";

import { useState } from "react";
import { CARD_LINK_CLASS, DayNumber, StateChip } from "@/features/player-page/components/PlayerCard";
import { shortDate } from "@/lib/utils/iso-date";
import { ENERGY_LABELS, formatSleepHours, type Checkin } from "../lib/checkin";

const FIRST_ROWS = 3;

/** The latest Check-ins, with the rest of the two weeks behind one tap. */
export function CheckinRows({ checkins }: { checkins: readonly Checkin[] }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? checkins : checkins.slice(0, FIRST_ROWS);
  return (
    <div>
      <ul className="-my-1 divide-y divide-forest/10">
        {visible.map((checkin) => (
          <li key={checkin.date} className="flex items-center gap-3 py-2.5 text-sm">
            <DayNumber className="w-11 text-lg">{shortDate(checkin.date)}</DayNumber>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>
                שינה {formatSleepHours(checkin.sleepHours)} שעות · אנרגיה {checkin.energy}/5, {ENERGY_LABELS[checkin.energy]}
              </span>
              {checkin.soreness && <StateChip tone="attention">עייפות שרירים</StateChip>}
            </div>
          </li>
        ))}
      </ul>
      {checkins.length > FIRST_ROWS && (
        <button type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll} className={CARD_LINK_CLASS}>
          {showAll ? "הצג פחות" : `הצג הכל (${checkins.length})`}
        </button>
      )}
    </div>
  );
}
