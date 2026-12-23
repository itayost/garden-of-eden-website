import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SessionTemplateList } from "@/features/workouts/components/SessionTemplateList";
import { listTemplatesAction } from "@/lib/actions/session-templates";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";

export const metadata: Metadata = {
  title: "תבניות אימון | Garden of Eden",
};

interface PageProps {
  searchParams: Promise<{ kind?: string }>;
}

export default async function SessionTemplatesPage({ searchParams }: PageProps) {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) redirect("/dashboard");

  const [result, { kind }] = await Promise.all([listTemplatesAction(), searchParams]);

  if ("error" in result) {
    return <p className="py-12 text-center text-destructive">{result.error}</p>;
  }

  return <SessionTemplateList templates={result.data} kind={kind === "block" ? "block" : "session"} />;
}
