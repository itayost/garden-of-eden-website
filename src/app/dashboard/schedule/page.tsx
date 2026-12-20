import { redirectWithoutSubject } from "@/features/view-as/lib/subject";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getMyScheduleAction } from "@/features/booking/lib/actions/schedule";
import { PlanStrip } from "@/features/booking/components/PlanStrip";
import { ScheduleClient } from "@/features/booking/components/ScheduleClient";
import { TraineeNotices } from "@/features/notices/components/TraineeNotices";
import { getMyNoticesAction } from "@/features/notices/lib/notices";
import { HubTabs } from "@/components/dashboard/HubTabs";

export const metadata: Metadata = { title: "אימונים | Garden of Eden" };

export default async function TraineeSchedulePage() {
  const [view, notices] = await Promise.all([getMyScheduleAction(), getMyNoticesAction()]);
  if ("error" in view) return redirectWithoutSubject("/dashboard/schedule");
  if (!view.canBook) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <HubTabs />
      <header>
        <h1 className="text-2xl font-bold">אימונים</h1>
        <p className="text-sm text-muted-foreground">הרשמה לאימונים, עד שבועיים קדימה.</p>
      </header>
      <TraineeNotices notices={notices} />
      <PlanStrip plan={view.plan} block={view.block} canAskParent={view.canAskParent} />
      <ScheduleClient view={view} />
    </div>
  );
}
