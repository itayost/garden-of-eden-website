import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ProgramTemplateBoard } from "@/features/training-programs/components/ProgramTemplateBoard";
import { loadProgramTemplate } from "@/features/training-programs/lib/queries";
import { listPrograms } from "@/features/workouts/lib/actions";
import { listTemplatesAction } from "@/lib/actions/session-templates";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { isValidUUID } from "@/lib/validations/common";

export const metadata: Metadata = {
  title: "תבנית של תוכנית | Garden of Eden",
};

/** The address of a template not saved yet. */
const NEW = "new";

export default async function ProgramTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) redirect("/dashboard");

  const { id } = await params;
  if (id !== NEW && !isValidUUID(id)) notFound();

  const [template, grids, templates] = await Promise.all([
    id === NEW ? null : loadProgramTemplate(id),
    listPrograms(),
    listTemplatesAction(),
  ]);
  if (id !== NEW && !template) notFound();

  return (
    <ProgramTemplateBoard
      template={template}
      grids={grids}
      // A failed list only costs the import and the saved blocks.
      templates={"success" in templates ? templates.data : []}
    />
  );
}
