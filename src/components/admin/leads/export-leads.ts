import Papa from "papaparse";
import { toast } from "sonner";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS, type Lead } from "@/types/leads";

/** Every lead of the open tab as a CSV file. */
export function exportLeadsCsv(leads: readonly Lead[]) {
  const rows = leads.map((lead) => ({
    שם: lead.name,
    טלפון: formatPhoneToLocal(lead.phone),
    טאב: lead.tab?.name ?? "",
    מקור: LEAD_SOURCE_LABELS[lead.source],
    סטטוס: LEAD_STATUS_LABELS[lead.status],
    מועדון: lead.club || "",
    שנתון: lead.birth_year ?? "",
    "מידע נוסף": lead.additional_info || "",
    "מאמן משוייך": lead.assigned_trainer?.full_name || "",
    מחיפה: lead.is_from_haifa ? "כן" : "לא",
    הערות: lead.note || "",
    תשלום: lead.payment ?? "",
    חודשים: lead.months ?? "",
    'סה"כ תשלום': lead.total_payment ?? "",
    "קבוצת גיל": lead.flow_age_group || "",
    קבוצה: lead.flow_team || "",
    תדירות: lead.flow_frequency || "",
    "תאריך יצירה": new Date(lead.created_at).toLocaleDateString("he-IL"),
    "עדכון אחרון": new Date(lead.updated_at).toLocaleDateString("he-IL"),
  }));

  const blob = new Blob(["\uFEFF" + Papa.unparse(rows)], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `לידים-${new Date().toISOString().split("T")[0]}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  toast.success(`יוצאו ${leads.length} לידים`);
}
