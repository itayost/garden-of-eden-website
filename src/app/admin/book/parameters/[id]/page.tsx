import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getParameterForEdit } from "@/features/development-book/lib/actions/admin-book-parameters";
import { listMuscles } from "@/features/development-book/lib/actions/admin-book-muscles";
import { ParameterEditor } from "@/features/development-book/components/admin/parameter/ParameterEditor";
import { PARAMETER_SECTIONS } from "@/features/development-book/lib/parameter-form";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ section?: string }>;
}

export const metadata: Metadata = {
  title: "עריכת פרמטר | Garden of Eden",
};

export default async function AdminParameterEditPage({ params, searchParams }: PageProps) {
  const [{ id }, { section }] = await Promise.all([params, searchParams]);
  const [parameter, muscles] = await Promise.all([getParameterForEdit(id), listMuscles()]);
  if (!parameter) notFound();

  // The key remounts the form for another parameter: its state is set only once.
  return (
    <ParameterEditor
      key={id}
      parameter={parameter}
      muscles={muscles}
      initialSection={PARAMETER_SECTIONS.find(({ key }) => key === section)?.key ?? "identity"}
    />
  );
}
