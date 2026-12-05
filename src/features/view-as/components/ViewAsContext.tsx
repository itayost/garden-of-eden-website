"use client";

import { createContext, useContext } from "react";

export interface ViewAsState {
  /** A staff member is viewing the trainee area as this Trainee: read only. */
  viewing: boolean;
  firstName: string;
}

const ViewAsContext = createContext<ViewAsState>({ viewing: false, firstName: "" });

export function ViewAsProvider({ value, children }: { value: ViewAsState; children: React.ReactNode }) {
  return <ViewAsContext.Provider value={value}>{children}</ViewAsContext.Provider>;
}

/** Whether this render is a staff member's read-only view as a player. */
export function useViewAs(): ViewAsState {
  return useContext(ViewAsContext);
}

export const VIEW_AS_READ_ONLY_TITLE = "במצב צפייה לא שומרים שינויים";

export function readOnlyDescription(firstName: string): string {
  return firstName
    ? `כדי לפעול בשם ${firstName}, צאו מהצפייה ופעלו מהדף שלו בניהול.`
    : "כדי לפעול בשם השחקן, צאו מהצפייה ופעלו מהדף שלו בניהול.";
}
