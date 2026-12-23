"use client";

import { Plus } from "lucide-react";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { ListWithPanel } from "@/components/admin/lists/ListWithPanel";
import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { reorderBranchesAction, type BranchWithCount } from "@/features/branches/lib/actions/admin-branches";
import { NEW_ENTRY, useEditPanel } from "@/hooks/useEditPanel";
import { useServerAct } from "@/hooks/useServerAct";
import { moveOne } from "@/lib/utils/collections";
import { BranchForm } from "./BranchForm";
import { branchRowId, BranchTable } from "./BranchTable";

/** The academy's branches in their order, with the picked one's form beside them. */
export function BranchesClient({ initialBranches }: { initialBranches: BranchWithCount[] }) {
  const { busy: reordering, run } = useServerAct();
  const { openId, open, close, setDirty, panel } = useEditPanel(branchRowId);
  const editing = initialBranches.find((branch) => branch.id === openId) ?? null;

  const move = (index: number, step: -1 | 1) => {
    const ids = initialBranches.map((branch) => branch.id);
    run(async () => reorderBranchesAction(moveOne(ids, index, step)));
  };

  return (
    <>
      <TopBarActions>
        <Button variant="brand" className={TOP_BAR_BUTTON_CLASS} onClick={() => open(NEW_ENTRY)} aria-label="סניף חדש">
          <Plus aria-hidden="true" />
          <span>
            <span className="max-lg:hidden">סניף </span>חדש
          </span>
        </Button>
      </TopBarActions>
      <ListWithPanel
        panelRef={panel}
        list={
          <div className={LIST_CARD_CLASS}>
            {initialBranches.length === 0 ? (
              <p className={LIST_EMPTY_CLASS}>{'אין סניפים עדיין. מתחילים מ"סניף חדש".'}</p>
            ) : (
              <BranchTable branches={initialBranches} openId={openId} reordering={reordering} onOpen={open} onMove={move} />
            )}
          </div>
        }
        panel={
          (editing || openId === NEW_ENTRY) && (
            <BranchForm
              key={openId}
              branch={editing}
              onDirty={setDirty}
              onClose={close}
              onSaved={close}
            />
          )
        }
      />
    </>
  );
}
