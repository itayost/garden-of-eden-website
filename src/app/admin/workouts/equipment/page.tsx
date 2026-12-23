import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { EquipmentClient } from "@/components/admin/equipment/EquipmentClient";
import { AttentionNote } from "@/components/admin/lists/AttentionNote";
import { listEquipmentWithUsageAction } from "@/lib/actions/equipment";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";

export const metadata: Metadata = {
  title: "ציוד | Garden of Eden",
};

export default async function EquipmentPage() {
  const { error: authError, profile } = await verifyAdminOrTrainer();
  if (authError) redirect("/dashboard");

  const result = await listEquipmentWithUsageAction();

  return (
    <>
      <h1 className="sr-only">קטלוג הציוד</h1>
      {"error" in result ? (
        <AttentionNote role="alert" title={result.error}>
          רעננו את הדף. אם זה חוזר, נסו שוב בעוד כמה דקות.
        </AttentionNote>
      ) : (
        <EquipmentClient equipment={result.data} isAdmin={profile!.role === "admin"} />
      )}
    </>
  );
}
