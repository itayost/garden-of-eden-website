"use client";

import { useEffect } from "react";

/** The browser's own question before a page with unsaved changes is closed or reloaded. */
export function useUnsavedWarning(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;
    const ask = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
}

/** The same question for a link inside the site. */
export const confirmLeaving = (dirty: boolean): boolean =>
  !dirty || window.confirm("יש שינויים שלא נשמרו. לעזוב בכל זאת?");
