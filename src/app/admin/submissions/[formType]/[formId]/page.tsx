import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/admin/lists/BackLink";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { FormPanel } from "@/features/submissions/components/FormPanel";
import { formView } from "@/features/submissions/lib/form-view";
import { isFormKind, TAB_LABELS } from "@/features/submissions/lib/kinds";
import { formById } from "@/features/submissions/lib/queries/forms";
import { verifyAdminOrTrainer } from "@/lib/actions/shared/verify-admin";
import { cn } from "@/lib/utils";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/utils/uuid";

interface FormPageProps {
  params: Promise<{ formType: string; formId: string }>;
}

/** One form by its own address; the submissions list opens the same panel beside itself. */
export default async function FormPage({ params }: FormPageProps) {
  const { formType, formId } = await params;
  if (!isFormKind(formType) || !isValidUUID(formId)) notFound();

  const { error } = await verifyAdminOrTrainer();
  if (error) redirect("/dashboard");

  // Null also when the trainee is outside the caller's branches.
  const form = await formById(formType, formId);
  if (!form) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-2">
      <h1 className="sr-only">שאלון {TAB_LABELS[formType]}</h1>
      <BackLink href={`/admin/submissions?tab=${formType}`}>כל השאלונים</BackLink>
      <div className={cn(LIST_CARD_CLASS, "p-4 lg:p-6")}>
        <FormPanel view={formView(formType, form, israelToday())} />
      </div>
    </div>
  );
}
