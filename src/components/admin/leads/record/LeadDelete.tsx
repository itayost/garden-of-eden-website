"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { deleteLeadAction } from "@/lib/actions/admin-leads";
import type { Lead } from "@/types/leads";

export function LeadDelete({ lead, onDeleted }: { lead: Lead; onDeleted: () => void }) {
  const router = useRouter();
  return (
    <DeleteConfirmDialog
      title="מחיקת ליד"
      description={
        <span>
          האם למחוק את הליד <strong>{lead.name}</strong>? כל הנתונים הקשורים (יומן קשר, הודעות) יימחקו לצמיתות.
        </span>
      }
      successMessage="ליד נמחק בהצלחה"
      errorMessage="שגיאה במחיקת ליד"
      onDelete={() => deleteLeadAction(lead.id)}
      onSuccess={() => {
        onDeleted();
        router.refresh();
      }}
      trigger={
        <Button variant="ghost" size="tap" className="text-destructive hover:text-destructive">
          <Trash2 aria-hidden="true" />
          מחיקת הליד
        </Button>
      }
    />
  );
}
