import type { Metadata } from "next";
import { BookScreen } from "@/features/development-book/components/admin/tree/BookScreen";
import { listBookAdminTree } from "@/features/development-book/lib/actions/admin-book-categories";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";

export const metadata: Metadata = {
  title: "ספר פיתוח שחקן | Garden of Eden",
};

export default async function AdminBookPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [{ category }, categories, { profile }] = await Promise.all([
    searchParams,
    listBookAdminTree(),
    verifyAdminOrTrainer(),
  ]);

  return (
    <>
      <h1 className="sr-only">ספר פיתוח</h1>
      <BookScreen categories={categories} initialCategory={category ?? null} isAdmin={profile?.role === "admin"} />
    </>
  );
}
