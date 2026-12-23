import type { Metadata } from "next";
import { Suspense } from "react";

import { ListSkeleton } from "@/components/admin/lists/ListSkeleton";
import { ExerciseLibrary } from "@/features/workouts/components/library/ExerciseLibrary";

export const metadata: Metadata = {
  title: "מאגר תרגילים | Garden of Eden",
};

export default function AdminExercisesPage() {
  return (
    <>
      <h1 className="sr-only">מאגר תרגילים</h1>
      {/* The filters are read from the address, which this statically rendered
          page must bound with Suspense. */}
      <Suspense fallback={<ListSkeleton />}>
        <ExerciseLibrary />
      </Suspense>
    </>
  );
}
