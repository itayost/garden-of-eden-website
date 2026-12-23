"use client";

import { useState } from "react";
import { toast } from "sonner";
import { usePhonePanel } from "./usePhonePanel";

/** The open entry when what is open is a new one. */
export const NEW_ENTRY = "new";

/**
 * A form open beside its list: which entry, and the refusal to leave changes
 * that were not saved. `rowId` gives a row's DOM id, for the way back on a
 * phone (`usePhonePanel`).
 */
export function useEditPanel(rowId: (id: string) => string, initial: string | null = null) {
  const [openId, setOpenId] = useState<string | null>(initial);
  const [dirty, setDirty] = useState(false);
  const panel = usePhonePanel(openId, rowId);

  const close = () => {
    setOpenId(null);
    setDirty(false);
  };
  /** False when the open form holds changes; it stays open and says so. */
  const mayLeave = () => {
    if (!dirty) return true;
    toast.error("יש שינויים שלא נשמרו. שמרו או בטלו אותם קודם.");
    return false;
  };
  const open = (id: string) => {
    if (id !== openId && mayLeave()) setOpenId(id);
  };
  /** Opens an entry with nothing left to save, such as the one a form just added. */
  const show = (id: string) => {
    setDirty(false);
    setOpenId(id);
  };
  return { openId, open, show, close, mayLeave, onDirty: () => setDirty(true), setDirty, dirty, panel };
}
