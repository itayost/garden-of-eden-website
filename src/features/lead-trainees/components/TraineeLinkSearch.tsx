"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { searchLeadTraineesAction } from "../lib/actions/lead-trainees";
import { nameSearchTerm, type TraineeChoice } from "../lib/rules";

const SEARCH_DELAY_MS = 300;

interface TraineeLinkSearchProps {
  readonly suggestions: readonly TraineeChoice[];
  readonly linkedIds: readonly string[];
  readonly busy: boolean;
  readonly onPick: (profileId: string) => void;
  readonly onCancel: () => void;
}

/** Finds a trainee by name to link to the lead; before typing, offers those who may be the child. */
export function TraineeLinkSearch({ suggestions, linkedIds, busy, onPick, onCancel }: TraineeLinkSearchProps) {
  const [typed, setTyped] = useState("");
  /** The answer, with the term it answers, so an older one is never shown for a newer term. */
  const [answer, setAnswer] = useState<{ term: string; choices: readonly TraineeChoice[]; error?: string } | null>(null);
  const term = nameSearchTerm(typed);

  useEffect(() => {
    if (!term) return;
    let live = true;
    const show = (choices: readonly TraineeChoice[], error?: string) => {
      if (live) setAnswer({ term, choices, error });
    };
    const timer = setTimeout(() => {
      searchLeadTraineesAction(term)
        .then((result) => ("error" in result ? show([], result.error) : show(result.data)))
        .catch(() => show([], "שגיאה בחיפוש מתאמנים"));
    }, SEARCH_DELAY_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [term]);

  const current = term && answer?.term === term ? answer : null;
  const choices = (term ? (current?.choices ?? []) : suggestions).filter(({ profileId }) => !linkedIds.includes(profileId));

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <Label htmlFor="lead-trainee-search" className="text-xs">שם המתאמן</Label>
        <Input
          id="lead-trainee-search"
          value={typed}
          autoComplete="off"
          placeholder="חיפוש לפי שם"
          onChange={(event) => setTyped(event.target.value)}
        />
      </div>
      {!term && choices.length > 0 && (
        <p className="text-xs text-muted-foreground">אותו שם משפחה, נרשמו סמוך לליד:</p>
      )}
      <div aria-live="polite">
        {current?.error && <p className="text-sm text-destructive">{current.error}</p>}
        {current && !current.error && choices.length === 0 && (
          <p className="text-sm text-muted-foreground">לא נמצא מתאמן בשם הזה.</p>
        )}
        {term && !current && <p className="text-sm text-muted-foreground">מחפש...</p>}
      </div>
      {choices.length > 0 && (
        <ul className="divide-y rounded-md border">
          {choices.map(({ profileId, name, branches }) => (
            <li key={profileId}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onPick(profileId)}
                className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm hover:bg-muted disabled:opacity-50"
              >
                <span className="truncate font-medium">{name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{branches.join(", ") || "ללא סניף"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
        ביטול
      </Button>
    </div>
  );
}
