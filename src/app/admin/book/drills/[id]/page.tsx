import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDrillForEdit } from "@/features/development-book/lib/actions/admin-book-drills";
import { DrillCardForm } from "@/features/development-book/components/admin/DrillCardForm";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "עריכת תרגיל | Garden of Eden",
};

export default async function AdminDrillEditPage({ params }: PageProps) {
  const { id } = await params;
  const result = await getDrillForEdit(id);

  if (!result) {
    notFound();
  }

  // The key remounts the form for another drill: its state is set only once.
  return <DrillCardForm key={id} drill={result.drill} card={result.card} />;
}
