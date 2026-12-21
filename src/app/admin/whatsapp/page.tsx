import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Db } from "@/lib/supabase/must-read";
import { anthropicConfigured } from "@/features/weekly-reports/lib/writer/client";
import { cn } from "@/lib/utils";
import { isValidUUID } from "@/lib/validations/common";
import { staffReplyTemplateConfigured } from "@/lib/whatsapp/plan-templates";
import { requireInboxStaff } from "@/features/service-bot/lib/access";
import {
  loadActiveBranches,
  loadBotSwitches,
  loadInbox,
  loadInboxVersion,
  loadThread,
} from "@/features/service-bot/lib/queries";
import { switchRows, testPhonesFrom } from "@/features/service-bot/lib/bot/gate";
import { BotSwitches } from "@/features/service-bot/components/BotSwitches";
import { AutoRefresh } from "@/features/service-bot/components/AutoRefresh";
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
  // Read before the data, so a change while the page reads is caught by the next poll.
  const version = await loadInboxVersion(db);
  const [rows, thread, switches] = await Promise.all([
    loadInbox(db, staff),
    conversationId ? loadThread(db, staff, conversationId, now) : Promise.resolve(null),
    staff.role === "admin" ? botSwitchCard(db) : Promise.resolve(null),
  ]);
  const callbackReady = staffReplyTemplateConfigured();

  return (
    <div className="space-y-4">
      <AutoRefresh seconds={REFRESH_SECONDS} version={version} />
      <header>
        <h1 className="mb-1 text-3xl font-bold">שיחות וואטסאפ</h1>
        <p className="text-muted-foreground">ההודעות שמגיעות למספר המערכת 054-932-1945</p>
      </header>
      {switches}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className={cn(thread && "hidden lg:block")}>
          <InboxList rows={rows} activeId={thread?.id ?? null} now={now} />
        </div>
        {thread ? (
          <ThreadView key={thread.id} thread={thread} now={now} callbackReady={callbackReady} />
        ) : (
          <p className="hidden py-12 text-center text-sm text-muted-foreground lg:block">
            {conversationId ? "השיחה לא נמצאה" : "בחרו שיחה מהרשימה"}
          </p>
        )}
      </div>
    </div>
  );
}

/** The bot's switches for Admins, with what keeps it silent besides them. */
async function botSwitchCard(db: Db) {
  const [switches, branches] = await Promise.all([loadBotSwitches(db), loadActiveBranches(db)]);
  const notes = [
    ...(anthropicConfigured() ? [] : ["חסר ANTHROPIC_API_KEY, ולכן הבוט לא עונה לאף אחד."]),
    ...(testPhonesFrom(process.env.WHATSAPP_BOT_TEST_PHONES) ? ["מצב בדיקה: הבוט עונה רק למספרים שב-WHATSAPP_BOT_TEST_PHONES."] : []),
    "הבוט עונה כברירת מחדל. המתגים נועדו רק לעצור אותו: כבוי במתג הכללי עוצר הכל, וכבוי במתג סניף עוצר את השיחות של אותו סניף.",
  ];
  return (
    <BotSwitches rows={switchRows(switches, branches)} notes={notes} />
  );
}
