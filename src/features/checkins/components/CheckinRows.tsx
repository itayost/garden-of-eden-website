"use client";

import { useState } from "react";
import { CARD_LINK_CLASS, DayNumber, StateChip } from "@/features/player-page/components/PlayerCard";
import { shortDate } from "@/lib/utils/iso-date";
import { ENERGY_LABELS, formatSleepHours, type Checkin } from "../lib/checkin";

/** Every Check-in of the two weeks, day by day, behind one tap. */
export function CheckinRows({ checkins }: { checkins: readonly Checkin[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {open && (
        <ul className="-mt-1 divide-y divide-forest/10">
          {checkins.map((checkin) => (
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
      )}
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={CARD_LINK_CLASS}>
        {open ? "הצג פחות" : `הצג הכל (${checkins.length})`}
      </button>
    </div>
  );
}
