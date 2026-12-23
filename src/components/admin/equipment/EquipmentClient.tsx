"use client";

import Link from "next/link";
import { Plus, Printer } from "lucide-react";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { ListWithPanel } from "@/components/admin/lists/ListWithPanel";
import { TOP_BAR_WIDE_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { NEW_ENTRY, useEditPanel } from "@/hooks/useEditPanel";
import type { EquipmentWithUsage } from "@/types/equipment";
import { EquipmentForm } from "./EquipmentForm";
import { equipmentRowId, EquipmentTable } from "./EquipmentTable";

interface EquipmentClientProps {
  equipment: EquipmentWithUsage[];
  /** Only an Admin changes the catalog; everyone prints its stickers. */
  isAdmin: boolean;
}

/**
 * The studio's machines, with the picked one's form beside them. Each one's
 * QR sticker opens /dashboard/scan/<code>; the printable sheet is a page of
 * its own.
 */
export function EquipmentClient({ equipment, isAdmin }: EquipmentClientProps) {
  const { openId, open, close, setDirty, panel } = useEditPanel(equipmentRowId);
  const editing = equipment.find((item) => item.id === openId) ?? null;
  const formOpen = isAdmin && (editing !== null || openId === NEW_ENTRY);
  // Left out, not disabled: a link ignores `disabled`.
  const printable = equipment.length > 0;

  const printLink = (
    <Link href="/print/equipment-stickers" target="_blank">
      <Printer aria-hidden="true" />
      הדפסת מדבקות
    </Link>
  );
  const newButton = (
    <>
      <Plus aria-hidden="true" />
      ציוד חדש
    </>
  );

  return (
    <>
      <TopBarActions>
        {printable && (
          <Button variant="outline" className={TOP_BAR_WIDE_CLASS} asChild>
            {printLink}
          </Button>
        )}
        {isAdmin && (
          <Button variant="brand" className={TOP_BAR_WIDE_CLASS} onClick={() => open(NEW_ENTRY)}>
            {newButton}
          </Button>
        )}
      </TopBarActions>
      <ListWithPanel
        panelRef={panel}
        list={
          <div className="space-y-3">
            {(printable || isAdmin) && (
              <div className="flex gap-2 lg:hidden">
                {isAdmin && (
                  <Button variant="brand" size="tap" className="flex-1" onClick={() => open(NEW_ENTRY)}>
                    {newButton}
                  </Button>
                )}
                {printable && (
                  <Button variant="outline" size="tap" className="flex-1" asChild>
                    {printLink}
                  </Button>
                )}
              </div>
            )}
            <div className={LIST_CARD_CLASS}>
              {equipment.length === 0 ? (
                <p className={LIST_EMPTY_CLASS}>
                  {isAdmin ? 'אין ציוד בקטלוג עדיין. מתחילים מ"ציוד חדש".' : "אין ציוד בקטלוג עדיין."}
                </p>
              ) : (
                <EquipmentTable equipment={equipment} openId={openId} onOpen={isAdmin ? open : null} />
              )}
            </div>
          </div>
        }
        panel={formOpen && <EquipmentForm key={openId} equipment={editing} onDirty={setDirty} onClose={close} />}
      />
    </>
  );
}
