import "server-only";

import { revalidatePath } from "next/cache";

/** The two screens that show leads: the leads page and the staff home's tasks. */
export function revalidateLeads(): void {
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}
