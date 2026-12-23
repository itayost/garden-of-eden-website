import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProgramTemplatesScreen } from "@/features/training-programs/components/ProgramTemplatesScreen";
import { TemplateKindNav, type TemplateListKind } from "@/features/training-programs/components/TemplateKindNav";
import { defaultStart } from "@/features/training-programs/lib/board-state";
import { loadOnlineTrainees, loadProgramTemplates } from "@/features/training-programs/lib/queries";
import { SessionTemplateList } from "@/features/workouts/components/SessionTemplateList";
import { listTemplatesAction } from "@/lib/actions/session-templates";
import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { startOfWeek } from "@/lib/utils/schedule-week";
import { israelToday } from "@/lib/utils/tasks";

export const metadata: Metadata = {
  title: "תבניות | Garden of Eden",
};

interface PageProps {
  searchParams: Promise<{ kind?: string }>;
}

const readKind = (value: string | undefined): TemplateListKind => (value === "session" || value === "block" ? value : "program");

export default async function TemplatesPage({ searchParams }: PageProps) {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) redirect("/dashboard");

  const kind = readKind((await searchParams).kind);
  const loadTrainees = async () => {
    if (kind !== "program") return [];
    const scope = await getBranchScopeAction();
    return "success" in scope ? loadOnlineTrainees(scope.data.scope) : [];
  };
  const [result, programs, trainees] = await Promise.all([listTemplatesAction(), loadProgramTemplates(), loadTrainees()]);

  if ("error" in result) {
    return <p className="py-12 text-center text-destructive">{result.error}</p>;
  }

  const nav = (
    <TemplateKindNav
      kind={kind}
      counts={{
        program: programs.length,
        session: result.data.filter((template) => template.kind === "session").length,
        block: result.data.filter((template) => template.kind === "block").length,
      }}
    />
  );
  if (kind !== "program") return <SessionTemplateList templates={result.data} kind={kind} nav={nav} />;

  const today = israelToday();
  return <ProgramTemplatesScreen templates={programs} trainees={trainees} startsOn={defaultStart([], startOfWeek(today), today)} nav={nav} />;
}
