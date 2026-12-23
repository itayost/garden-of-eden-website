export type ProgressView = "trainees" | "lessons";

/** ?view=lessons, anything else is the per-trainee list. */
export function progressViewFrom(value: string | undefined): ProgressView {
  return value === "lessons" ? "lessons" : "trainees";
}

/** The query a link adds to keep the chosen view. */
export function progressViewQuery(view: ProgressView): string {
  return view === "lessons" ? "&view=lessons" : "";
}
