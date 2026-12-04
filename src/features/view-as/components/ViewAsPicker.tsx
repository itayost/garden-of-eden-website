"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, Loader2, Lock, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { BranchOption } from "@/types/branches";
import type { PickerRow, PickerTone } from "../types";
import { searchViewAsTraineesAction, startViewAsAction } from "../lib/actions/view-as";
import { pickerSearch } from "../lib/rules";

const TONE_CLASS: Record<PickerTone, string> = {
  ok: "bg-success/10 text-success",
  warn: "bg-warning/15 text-warning-emphasis",
  muted: "bg-muted text-muted-foreground",
};

const SEARCH_DELAY_MS = 300;
/** The most rows a search returns (searchViewAsTraineesAction). */
const SEARCH_LIMIT = 20;

type SearchState =
  | { kind: "idle" }
  | { kind: "loading"; rows: PickerRow[] }
  | { kind: "done"; rows: PickerRow[] }
  | { kind: "error"; message: string };

interface ViewAsPickerProps {
  branches: BranchOption[];
  recent: PickerRow[];
}

/**
 * Search a Trainee by name or phone, narrowed by branch, and open the trainee
 * area as them. With nothing typed it lists the ones this staff member viewed
 * last.
 */
export function ViewAsPicker({ branches, recent }: ViewAsPickerProps) {
  const [query, setQuery] = useState("");
  const [branchId, setBranchId] = useState<string | null>(null);
  const [search, setSearch] = useState<SearchState>({ kind: "idle" });
  const [opening, setOpening] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const searching = pickerSearch(query).kind !== "none";

  useEffect(() => {
    if (!searching) return;
    let cancelled = false;
    const id = window.setTimeout(async () => {
      // Keep what is on screen while the next answer loads, so the list does
      // not blink empty on every keystroke.
      setSearch((prev) => ({ kind: "loading", rows: prev.kind === "done" || prev.kind === "loading" ? prev.rows : [] }));
      try {
        const result = await searchViewAsTraineesAction({ query, branchId });
        if (cancelled) return;
        setSearch("error" in result ? { kind: "error", message: result.error } : { kind: "done", rows: result.rows });
      } catch {
        if (!cancelled) setSearch({ kind: "error", message: "החיפוש נכשל, נסו שוב" });
      }
    }, SEARCH_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [query, branchId, searching]);

  const open = (row: PickerRow) => {
    setOpening(row.id);
    startTransition(async () => {
      const result = await startViewAsAction(row.id);
      if (result?.error) {
        toast.error(result.error);
        setOpening(null);
      }
    });
  };

  const visibleRecent = branchId === null ? recent : [];
  const rows = searching ? (search.kind === "done" || search.kind === "loading" ? search.rows : []) : visibleRecent;

  return (
    <div className="mx-auto max-w-xl">
      <section
        aria-labelledby="view-as-title"
        className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_12px_32px_rgba(10,20,12,0.08)]"
      >
        <div className="px-5 pt-5 sm:px-7 sm:pt-6">
          <h1 id="view-as-title" className="text-2xl font-extrabold leading-tight">
            צפייה כשחקן
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            בחרו שחקן ותראו את האתר בדיוק כמו שהוא רואה אותו.
          </p>
        </div>

        <div className="space-y-3 px-5 pt-4 sm:px-7">
          <label className="flex h-12 items-center gap-2.5 rounded-xl border-2 border-input px-3.5 focus-within:border-primary">
            <Search className="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">חיפוש שחקן</span>
            <input
              id="view-as-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="חיפוש לפי שם או טלפון"
              autoComplete="off"
              autoFocus
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </label>
          {branches.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="סינון לפי סניף">
              <BranchChip active={branchId === null} onClick={() => setBranchId(null)}>
                כל הסניפים שלי
              </BranchChip>
              {branches.map((branch) => (
                <BranchChip key={branch.id} active={branchId === branch.id} onClick={() => setBranchId(branch.id)}>
                  {branch.nameHe}
                </BranchChip>
              ))}
            </div>
          )}
        </div>

        <div
          className={cn(
            "px-5 pb-1 pt-4 text-[13px] font-semibold sm:px-7",
            searching && search.kind === "error" ? "text-destructive" : "text-muted-foreground",
          )}
          aria-live="polite"
        >
          {searching
            ? search.kind === "loading"
              ? "מחפש..."
              : search.kind === "done"
                ? search.rows.length === 0
                  ? "לא נמצאו שחקנים"
                  : search.rows.length >= SEARCH_LIMIT
                    ? `${SEARCH_LIMIT} הראשונים. הוסיפו עוד אותיות כדי לדייק`
                    : `${search.rows.length} שחקנים`
                : search.kind === "error"
                  ? search.message
                  : ""
            : visibleRecent.length > 0
              ? "נצפו לאחרונה"
              : "הקלידו לפחות שתי אותיות של השם, או שלוש ספרות של הטלפון"}
        </div>

        <ul className="space-y-0.5 px-3 pb-3 sm:px-4">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => open(row)}
                disabled={opening !== null}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary disabled:opacity-60"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-[15px] font-bold text-primary">
                  {initials(row.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">{row.name}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {[row.branches, row.ageGroup].filter(Boolean).join(" · ")}
                    {row.phone && (
                      <>
                        {row.branches || row.ageGroup ? " · " : ""}
                        <span dir="ltr">{row.phone}</span>
                      </>
                    )}
                  </span>
                </span>
                <span
                  className={cn(
                    "hidden h-[26px] shrink-0 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-semibold sm:flex",
                    TONE_CLASS[row.plan.tone],
                  )}
                >
                  {row.plan.label}
                </span>
                <span className="flex h-9 shrink-0 items-center gap-1.5 rounded-[9px] bg-brand-lime px-3 text-sm font-bold text-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 max-sm:px-2 max-sm:opacity-100 [@media(hover:none)]:opacity-100">
                  {opening === row.id ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <>
                      <span className="max-sm:sr-only">כניסה</span>
                      <ArrowLeft className="size-4" aria-hidden="true" />
                    </>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-start gap-2.5 border-t border-border bg-muted/60 px-5 py-3.5 text-[13px] leading-relaxed text-muted-foreground sm:px-7">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            קריאה בלבד: אי אפשר להזמין, לבטל, למלא טפסים או לשלם בשם השחקן. כל כניסה נרשמת ביומן הפעילות של השחקן,
            עם שמך. הצפייה נסגרת מעצמה אחרי 30 דקות.
          </span>
        </div>
      </section>
    </div>
  );
}

function BranchChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-9 rounded-full px-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        active ? "bg-ink font-semibold text-white" : "border border-border bg-background hover:bg-secondary",
      )}
    >
      {children}
    </button>
  );
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("");
}
