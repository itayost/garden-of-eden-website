import { createHash } from "crypto";

/**
 * The id of the `leads` row a Meta lead becomes: always the same uuid for the
 * same Meta lead, so the database itself refuses a second row when two runs
 * overlap, or when a run stopped before recording the lead in `meta_leads`.
 */
export function leadRowId(metaLeadId: string): string {
  const hex = createHash("sha256").update(`meta-lead:${metaLeadId}`).digest("hex");
  // Version 8 (made by the application) and the standard variant.
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return [hex.slice(0, 8), hex.slice(8, 12), `8${hex.slice(13, 16)}`, `${variant}${hex.slice(17, 20)}`, hex.slice(20, 32)].join("-");
}
