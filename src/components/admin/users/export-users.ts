import Papa from "papaparse";
import { toast } from "sonner";
import { formatPhoneToLocal } from "@/lib/validations/common";
import type { ProfileWithBranches } from "@/types/branches";

/** Downloads the users as a CSV with Hebrew column names; the BOM keeps the Hebrew right in Excel. */
export function exportUsersCsv(users: readonly ProfileWithBranches[]) {
  if (users.length === 0) {
    toast.error("אין נתונים לייצוא");
    return;
  }

  // Transform users to export format with Hebrew column names
  const csvData = users.map((user) => ({
    "שם": user.full_name || "",
    "טלפון": formatPhoneToLocal(user.phone),
    "תפקיד": roleToHebrew(user.role),
    "סניף": user.branchNames.join(", "),
    "סטטוס": user.is_active ? "פעיל" : "לא פעיל",
    "תאריך הצטרפות": formatDate(user.created_at),
  }));

  // Generate CSV with Papa.unparse
  const csv = Papa.unparse(csvData);

  // Create blob with BOM for Hebrew support in Excel
  // \uFEFF is the UTF-8 BOM character
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });

  // Create download link
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `משתמשים-${formatDateForFilename(new Date())}.csv`;
  link.click();

  // Cleanup
  URL.revokeObjectURL(link.href);

  toast.success(`יוצאו ${users.length} משתמשים`);
}

/**
 * Convert role to Hebrew display name
 */
function roleToHebrew(role: string | null): string {
  switch (role) {
    case "admin":
      return "מנהל";
    case "trainer":
      return "מאמן";
    case "trainee":
    default:
      return "מתאמן";
  }
}

/**
 * Format date for display in CSV
 */
function formatDate(dateString: string | null): string {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("he-IL");
}

/**
 * Format date for filename (YYYY-MM-DD)
 */
function formatDateForFilename(date: Date): string {
  return date.toISOString().split("T")[0];
}
