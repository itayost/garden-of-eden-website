import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MetricMapClient } from "@/features/development-book/components/admin/MetricMapClient";
import { loadMetricMapView } from "@/features/development-book/lib/queries/metric-map";
import { verifyAdmin } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "מיפוי מדדים | Garden of Eden",
};

export default async function AdminBookMetricsPage() {
  const { error } = await verifyAdmin();
  if (error) redirect("/admin/book");

  const { rows, parameters } = await loadMetricMapView(createAdminClient());

  return (
    <>
      <h1 className="sr-only">מיפוי מדדים לספר הפיתוח</h1>
      <MetricMapClient rows={rows} parameters={parameters} />
    </>
  );
}
