"use client";

import { useCallback, useEffect, useState } from "react";
import { parseAsBoolean, parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { ArrowRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { ListSkeleton } from "@/components/admin/lists/ListSkeleton";
import { SimpleTablePagination } from "@/components/admin/TablePagination";
import { TopBarActions, TOP_BAR_BUTTON_CLASS } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { usePhonePanel } from "@/hooks/usePhonePanel";
import { useRemoteList } from "@/hooks/useRemoteList";
import { listEquipmentAction } from "@/lib/actions/equipment";
import { cn } from "@/lib/utils";
import type { Equipment } from "@/types/equipment";
import { listExercises, listMainCategories } from "@/features/workouts/lib/actions";
import {
  EQUIPMENT_KIND_KEYS,
  MOVEMENT_PATTERN_KEYS,
  orderCategories,
} from "@/features/workouts/lib/exercise-options";
import {
  EXERCISES_PAGE_SIZE,
  type ExerciseFilters,
  type ExercisePage,
  type WorkoutExercise,
} from "@/features/workouts/lib/types";
import { ExerciseForm } from "./ExerciseForm";
import { ExerciseList, exerciseName, exerciseRowId } from "./ExerciseList";
import { LibraryFilterBar } from "./LibraryFilterBar";
import { LinkMachineBar } from "./LinkMachineBar";

/** The panel's subject while a new exercise is typed. */
const NEW = "new";

/** Filters live in the address: a filtered list can be shared and survives "back". */
const FILTER_PARSERS = {
  q: parseAsString.withDefault(""),
  cat: parseAsString.withDefault(""),
  pattern: parseAsStringLiteral(MOVEMENT_PATTERN_KEYS),
  kind: parseAsStringLiteral(EQUIPMENT_KIND_KEYS),
  level: parseAsInteger,
  /** Also the link of the equipment catalog: the exercises on one machine. */
  equipment: parseAsString.withDefault(""),
  novideo: parseAsBoolean.withDefault(false),
  page: parseAsInteger.withDefault(0),
};

interface LibraryQuery {
  filters: ExerciseFilters;
  page: number;
  /** Moves on after a save, so the same page is read again. */
  version: number;
}

async function readLibrary({ filters, page }: LibraryQuery): Promise<ExercisePage> {
  const result = await listExercises(filters, page);
  if ("error" in result) throw new Error(result.error);
  return result;
}

/** The exercise library: the list, and the picked exercise's form beside it (instead of it on a phone). */
export function ExerciseLibrary() {
  const [params, setParams] = useQueryStates(FILTER_PARSERS);
  const [version, setVersion] = useState(0);
  const [categories, setCategories] = useState<string[]>(() => orderCategories([]));
  const [machines, setMachines] = useState<Equipment[]>([]);
  const [ticked, setTicked] = useState<string[]>([]);
  const [open, setOpen] = useState<WorkoutExercise | typeof NEW | null>(null);
  const [dirty, setDirty] = useState(false);

  const { data, loading } = useRemoteList<LibraryQuery, ExercisePage>(
    {
      filters: {
        search: params.q,
        mainCategory: params.cat,
        pattern: params.pattern ?? undefined,
        kind: params.kind ?? undefined,
        level: params.level ?? undefined,
        equipmentId: params.equipment,
        withoutVideo: params.novideo,
      },
      page: params.page,
      version,
    },
    readLibrary,
    null,
    () => toast.error("שגיאה בטעינת התרגילים. רעננו את הדף."),
  );

  const readCategories = useCallback(() => {
    listMainCategories().then(setCategories, () => undefined);
  }, []);
  useEffect(readCategories, [readCategories]);
  useEffect(() => {
    listEquipmentAction().then(
      (result) => "success" in result && setMachines(result.data),
      () => undefined,
    );
  }, []);

  const rows = data?.rows ?? [];
  const shownTotal = data ? (params.novideo ? data.withoutVideo : data.total) : 0;
  const lastPage = Math.max(0, Math.ceil(shownTotal / EXERCISES_PAGE_SIZE) - 1);
  // The page emptied, as after the last row of the last page was deleted.
  useEffect(() => {
    if (!loading && data && params.page > lastPage) void setParams({ page: lastPage || null });
  }, [loading, data, params.page, lastPage, setParams]);

  const openId = open === NEW ? NEW : (open?.id ?? null);
  const panel = usePhonePanel(openId, exerciseRowId);

  // Ticks belong to the rows on screen, so a machine is only ever linked to
  // exercises the coach is looking at.
  const change = (next: Parameters<typeof setParams>[0]) => {
    setTicked([]);
    void setParams(next);
  };
  const close = () => {
    setOpen(null);
    setDirty(false);
  };
  const show = (next: WorkoutExercise | typeof NEW) => {
    if ((next === NEW ? NEW : next.id) === openId) return;
    if (dirty) {
      const name = open === NEW || open === null ? "בתרגיל החדש" : `ב"${exerciseName(open)}"`;
      toast.error(`השינויים ${name} עוד לא נשמרו. שמרו או סגרו אותם קודם.`);
      return;
    }
    setOpen(next);
  };
  const reload = () => {
    setTicked([]);
    setVersion((now) => now + 1);
    readCategories();
  };
  // The open form takes the new machine too, so saving it later does not undo the link.
  const linked = (ids: readonly string[], equipmentId: string | null) => {
    setOpen((now) => (now && now !== NEW && ids.includes(now.id) ? { ...now, equipmentId } : now));
    reload();
  };

  return (
    <div className="space-y-3 lg:space-y-4">
      <TopBarActions>
        <Button variant="brand" className={TOP_BAR_BUTTON_CLASS} onClick={() => show(NEW)}>
          <Plus aria-hidden="true" />
          תרגיל חדש
        </Button>
      </TopBarActions>

      <div className={cn("space-y-3", open && "max-lg:hidden")}>
        <LibraryFilterBar
          values={params}
          categories={categories}
          machines={machines}
          resultLabel={data ? `${shownTotal} תרגילים` : undefined}
          onChange={(next) => change({ ...next, page: null })}
        />
        <FilterChips
          label="אילו תרגילים"
          chips={[
            { key: "all", label: "הכול", count: data?.total },
            { key: "novideo", label: "בלי סרטון", count: data?.withoutVideo },
          ]}
          picked={params.novideo ? "novideo" : "all"}
          onPick={(key) => change({ novideo: key === "novideo" || null, page: null })}
        />
      </div>

      <div className={cn("items-start gap-5", open && "lg:grid lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_380px]")}>
        <div className={cn("min-w-0 space-y-3", open && "max-lg:hidden")} aria-busy={loading}>
          {ticked.length > 0 && (
            <LinkMachineBar ids={ticked} machines={machines} onClear={() => setTicked([])} onLinked={linked} />
          )}
          {!data && loading ? (
            <ListSkeleton />
          ) : (
            <div className={cn(LIST_CARD_CLASS, loading && "opacity-60")}>
              {rows.length === 0 ? (
                <p className={LIST_EMPTY_CLASS}>{data ? "אין תרגילים שמתאימים לסינון." : "התרגילים לא נטענו."}</p>
              ) : (
                // While the next rows load, those on screen are the old ones: not to be ticked or opened.
                <div inert={loading}>
                  <ExerciseList
                    rows={rows}
                    openId={openId}
                    ticked={ticked}
                    onTick={setTicked}
                    onOpen={show}
                    compact={open !== null}
                  />
                </div>
              )}
              {shownTotal > EXERCISES_PAGE_SIZE && (
                <div className="border-t border-forest/10 px-2">
                  <SimpleTablePagination
                    totalItems={shownTotal}
                    pageSize={EXERCISES_PAGE_SIZE}
                    currentPage={Math.min(params.page, lastPage)}
                    onPageChange={(page) => change({ page: page || null })}
                    itemLabel="תרגילים"
                    rangeSeparator=" עד "
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {open && (
          <div ref={panel} className="min-w-0 scroll-mt-20 lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100dvh-5.5rem)] lg:overflow-y-auto lg:rounded-[18px]">
            <button
              type="button"
              onClick={close}
              className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              חזרה לרשימה
            </button>
            <ExerciseForm
              key={openId}
              exercise={open === NEW ? null : open}
              categories={categories}
              machines={machines}
              onDirty={setDirty}
              onClose={close}
              onSaved={() => {
                close();
                reload();
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
