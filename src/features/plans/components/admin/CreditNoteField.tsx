"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recordCreditNoteAction } from "../../lib/actions/void-plan";

/** Records the number of the credit note issued by hand in Morning for a refund. */
export function CreditNoteField({ refundId }: { refundId: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const result = await recordCreditNoteAction({ refundId, creditNoteNumber: value });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("מספר הזיכוי נשמר");
      router.refresh();
    });

  return (
    <div className="space-y-1">
      <Label htmlFor={`credit-note-${refundId}`}>מספר חשבונית הזיכוי</Label>
      <div className="flex gap-2">
        <Input
          id={`credit-note-${refundId}`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-xl"
          disabled={pending}
        />
        <Button size="tap" onClick={save} disabled={pending || value.trim() === ""}>
          שמירה
        </Button>
      </div>
    </div>
  );
}
