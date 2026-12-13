import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";
import { isValidUUID } from "@/lib/validations/common";
import { requireInboxStaff } from "@/features/service-bot/lib/access";
import { loadBotSwitches, loadInbox, loadThread } from "@/features/service-bot/lib/queries";
import { AutoRefresh } from "@/features/service-bot/components/AutoRefresh";
import { BotSwitches, type SwitchRow } from "@/features/service-bot/components/BotSwitches";
import { InboxList } from "@/features/service-bot/components/InboxList";
import { ThreadView } from "@/features/service-bot/components/ThreadView";

export const metadata: Metadata = { title: "שיחות וואטסאפ | Garden of Eden" };

const REFRESH_SECONDS = 30;

interface PageProps {
  searchParams: Promise<{ c?: string }>;
}

/** The conversations on the system's WhatsApp number (054), for Admins and Branch managers. */
export default async function WhatsAppInboxPage({ searchParams }: PageProps) {
  const access = await requireInboxStaff();
  if ("error" in access) redirect("/admin");
  const { staff } = access;

  const requested = (await searchParams).c;
  const conversationId = requested && isValidUUID(requested) ? requested : null;
  const db = createAdminClient();
  const now = new Date();
  const switches = await loadBotSwitches(db);
  const [rows, thread, branches] = await Promise.all([
    loadInbox(db, staff, switches),
    conversationId ? loadThread(db, staff, switches, conversationId, now) : Promise.resolve(null),
    staff.isAdmin ? loadActiveBranches(db) : Promise.resolve([]),
  ]);

  const switchRows: SwitchRow[] = [
    { branchId: null, label: "כללי", enabled: switches.global },
    ...branches.map((b) => ({ branchId: b.id, label: b.name, enabled: switches.branches.get(b.id) === true })),
  ];
  const callbackReady = Boolean(process.env.WHATSAPP_STAFF_REPLY_TEMPLATE_NAME?.trim());

  return (
    <div className="space-y-4">
      <AutoRefresh seconds={REFRESH_SECONDS} />
      <header>
        <h1 className="mb-1 text-3xl font-bold">שיחות וואטסאפ</h1>
        <p className="text-muted-foreground">ההודעות שמגיעות למספר המערכת 054-932-1945</p>
      </header>
      {staff.isAdmin && <BotSwitches rows={switchRows} />}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className={cn(thread && "hidden lg:block")}>
          <InboxList rows={rows} activeId={thread?.id ?? null} now={now} />
        </div>
        {thread ? (
          <ThreadView thread={thread} now={now} callbackReady={callbackReady} />
        ) : (
          <p className="hidden py-12 text-center text-sm text-muted-foreground lg:block">
            {conversationId ? "השיחה לא נמצאה" : "בחרו שיחה מהרשימה"}
          </p>
        )}
      </div>
    </div>
  );
}

async function loadActiveBranches(db: ReturnType<typeof createAdminClient>) {
  const { data, error } = await db.from("branches").select("id, name_he").eq("is_active", true).order("order_index");
  if (error) throw new Error(`branches: ${error.message}`);
  return (data ?? []).map((b) => ({ id: b.id, name: b.name_he }));
}
