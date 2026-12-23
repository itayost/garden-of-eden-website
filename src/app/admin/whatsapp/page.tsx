import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Db } from "@/lib/supabase/must-read";
import { anthropicConfigured } from "@/features/weekly-reports/lib/writer/client";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { TopBarActions } from "@/components/layout/TopBarActions";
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
import { botStatus, switchRows, testPhonesFrom } from "@/features/service-bot/lib/bot/gate";
import { BotStops, BotSwitches } from "@/features/service-bot/components/BotSwitches";
import { AutoRefresh } from "@/features/service-bot/components/AutoRefresh";
import { InboxFilters, InboxList } from "@/features/service-bot/components/InboxList";
import { ThreadView } from "@/features/service-bot/components/ThreadView";

export const metadata: Metadata = { title: "שיחות וואטסאפ | Garden of Eden" };

const REFRESH_SECONDS = 30;
const SYSTEM_NUMBER = "מספר המערכת 054-932-1945";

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
  const [rows, thread, bot] = await Promise.all([
    loadInbox(db, staff),
    conversationId ? loadThread(db, staff, conversationId, now) : Promise.resolve(null),
    staff.role === "admin" ? readBot(db) : Promise.resolve(null),
  ]);
  const callbackReady = staffReplyTemplateConfigured();

  return (
    <div className={cn("flex flex-col gap-3 lg:h-[calc(100dvh-7rem)]", thread && "max-lg:-mx-4 max-lg:-mt-6")}>
      <AutoRefresh seconds={REFRESH_SECONDS} version={version} />
      <h1 className="sr-only">שיחות וואטסאפ</h1>
      <TopBarActions>
        <span className="hidden text-[13px] text-muted-foreground lg:inline">{SYSTEM_NUMBER}</span>
      </TopBarActions>
      <div className={cn("space-y-3", thread && "max-lg:hidden")}>
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <InboxFilters rows={rows} />
          </div>
          {bot && <BotSwitches rows={bot.rows} line={bot.status.line} />}
        </div>
        {bot && <BotStops stops={bot.status.stops} />}
        <p className="text-[13px] text-muted-foreground lg:hidden">{SYSTEM_NUMBER}</p>
      </div>
      <div className="min-h-0 flex-1 gap-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-1">
        <div className={cn("min-h-0", thread && "max-lg:hidden")}>
          <InboxList rows={rows} activeId={thread?.id ?? null} now={now} />
        </div>
        {thread ? (
          // On a phone the conversation takes the screen under the top bar and undoes the page's bottom padding.
          <div className="min-h-0 max-lg:-mb-8 max-lg:h-[calc(100dvh-3.5rem)]">
            <ThreadView key={thread.id} thread={thread} now={now} callbackReady={callbackReady} />
          </div>
        ) : (
          <div className={cn(LIST_CARD_CLASS, "hidden lg:block")}>
            <p className={LIST_EMPTY_CLASS}>{conversationId ? "השיחה לא נמצאה" : "בחרו שיחה מהרשימה"}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** The bot's switches for Admins, with what keeps it silent. */
async function readBot(db: Db) {
  const [switches, branches] = await Promise.all([loadBotSwitches(db), loadActiveBranches(db)]);
  const rows = switchRows(switches, branches);
  const status = botStatus(rows, {
    keyMissing: !anthropicConfigured(),
    testOnly: testPhonesFrom(process.env.WHATSAPP_BOT_TEST_PHONES) !== null,
  });
  return { rows, status };
}
