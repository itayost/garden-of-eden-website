import type { Metadata } from "next";
import { listMuscles } from "@/features/development-book/lib/actions/admin-book-muscles";
import { MusclesClient } from "@/features/development-book/components/admin/MusclesClient";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";

export const metadata: Metadata = {
  title: "ניהול שרירים | Garden of Eden",
};

export default async function AdminBookMusclesPage() {
  const [muscles, { profile }] = await Promise.all([listMuscles(), verifyAdminOrTrainer()]);

  return (
    <>
      <h1 className="sr-only">שרירים בספר הפיתוח</h1>
      <MusclesClient initialMuscles={muscles} isAdmin={profile?.role === "admin"} />
    </>
  );
}
