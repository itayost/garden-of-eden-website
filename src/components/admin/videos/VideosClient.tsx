"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { ListWithPanel } from "@/components/admin/lists/ListWithPanel";
import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { NEW_ENTRY, useEditPanel } from "@/hooks/useEditPanel";
import { dayChips, videoDays, type DayFilter } from "@/lib/videos/video-days";
import type { WorkoutVideo } from "@/types/database";
import { DaySection, videoRowId } from "./DaySection";
import { VideoForm } from "./VideoForm";

interface VideosClientProps {
  videos: WorkoutVideo[];
  /** Opens the page on an empty form (`?new=1`). */
  startNew: boolean;
}

/** The home exercise videos day by day, as trainees get them, with the picked one's form beside. */
export function VideosClient({ videos, startNew }: VideosClientProps) {
  const [day, setDay] = useState<DayFilter>("all");
  const [search, setSearch] = useState("");
  const { openId, open, close, setDirty, panel } = useEditPanel(videoRowId, startNew ? NEW_ENTRY : null);

  const days = videoDays(videos, { day, search });
  const editing = videos.find((video) => video.id === openId) ?? null;
  const searching = search.trim() !== "";

  const list = (
    <div className="space-y-3 lg:space-y-0 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-forest/10 lg:bg-card">
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:p-3.5">
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchLabel="חיפוש סרטון"
          filters={[]}
          className="lg:order-last lg:w-56 lg:[&>div]:max-w-none"
        />
        <FilterChips label="סינון לפי יום" chips={dayChips(videos)} picked={day} onPick={setDay} />
      </div>
      <div className={`${LIST_CARD_CLASS} lg:rounded-none lg:border-0 lg:border-t`}>
        {days.length === 0 ? (
          <p className={LIST_EMPTY_CLASS}>
            {searching ? "לא נמצאו סרטונים בשם הזה." : 'אין כאן סרטונים עדיין. מתחילים מ"סרטון חדש".'}
          </p>
        ) : (
          days.map((entry) => (
            <DaySection
              key={entry.day}
              entry={entry}
              // A search shows part of the day, so the place in it is not known here.
              movable={!searching}
              openId={openId}
              onOpen={open}
              onDeleted={(id) => {
                if (id === openId) close();
              }}
            />
          ))
        )}
      </div>
    </div>
  );

  return (
    <>
      <TopBarActions>
        <Button variant="brand" className={TOP_BAR_BUTTON_CLASS} onClick={() => open(NEW_ENTRY)} aria-label="סרטון חדש">
          <Plus aria-hidden="true" />
          <span>
            <span className="max-lg:hidden">סרטון </span>חדש
          </span>
        </Button>
      </TopBarActions>
      <ListWithPanel
        list={list}
        panelRef={panel}
        panel={
          (editing || openId === NEW_ENTRY) && (
            <VideoForm
              key={openId}
              video={editing}
              startDay={day === "all" ? 1 : Number(day)}
              onDirty={setDirty}
              onClose={close}
            />
          )
        }
      />
    </>
  );
}
