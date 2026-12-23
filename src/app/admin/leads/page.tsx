import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { LeadsScreen } from "@/components/admin/leads/LeadsScreen";
import { listTrainersForAssignmentAction } from "@/lib/actions/admin-trainers-list";
import { loadRegisteredLeadIds } from "@/features/lead-trainees/lib/queries";
import { createAdminClient } from "@/lib/supabase/admin";
import { listLeadTabsAction } from "@/lib/actions/admin-lead-tabs";
import {
  LEAD_SELECT_WITH_RELATIONS,
  type Lead,
} from "@/types/leads";
import { israelToday } from "@/lib/utils/tasks";
import type { LeadTab } from "@/types/lead-tabs";

export const metadata: Metadata = {
  title: "ניהול לידים | Garden of Eden",
};

interface PageProps {
  searchParams: Promise<{
    tab?: string;
    source?: string;
  }>;
}

const LEADS_PAGE_LIMIT = 2000;

function resolveActiveTab(
  tabs: LeadTab[],
  tabParam: string | undefined,
  sourceParam: string | undefined,
): LeadTab {
  const requested =
    tabParam?.toLowerCase().trim() ?? sourceParam?.toLowerCase().trim() ?? null;
  if (requested) {
    const match = tabs.find((t) => t.slug === requested);
    if (match) return match;
  }
  return tabs.find((t) => t.is_default) ?? tabs[0];
}

export default async function AdminLeadsPage({ searchParams }: PageProps) {
  const { error: authError, profile } = await verifyAdminOrTrainer();
  if (authError || !profile) redirect("/login");

  const supabase = await createClient();
  const params = await searchParams;

  const [tabsRes, trainersRes] = await Promise.all([
    listLeadTabsAction(),
    listTrainersForAssignmentAction(),
  ]);

  if ("error" in tabsRes) redirect("/dashboard");
  const tabs = tabsRes.data;
  if (tabs.length === 0) redirect("/dashboard");

  const activeTab = resolveActiveTab(tabs, params.tab, params.source);

  // Fetch the active tab's leads + a per-tab count in parallel. Counts use
  // `head: true, count: "exact"` so the DB returns only an aggregate — this
  // avoids PostgREST's default 1000-row return cap silently undercounting
  // once any tab exceeds 1000 leads.
  const [registeredLeadIds, activeRes, ...countResults] = await Promise.all([
    loadRegisteredLeadIds(createAdminClient(), activeTab.id),
    typedFrom(supabase, "leads")
      .select(LEAD_SELECT_WITH_RELATIONS)
      .eq("tab_id", activeTab.id)
      .order("created_at", { ascending: false })
      .limit(LEADS_PAGE_LIMIT),
    ...tabs.map((t) =>
      typedFrom(supabase, "leads")
        .select("id", { count: "exact", head: true })
        .eq("tab_id", t.id),
    ),
  ]);

  const typedLeads: Lead[] = (activeRes.data as Lead[] | null) || [];

  const counts: Record<string, number> = {};
  tabs.forEach((t, i) => {
    counts[t.slug] = countResults[i]?.count ?? 0;
  });

  const trainers =
    "data" in trainersRes && trainersRes.data ? trainersRes.data : [];
  const canManage = profile.role === "admin" || profile.role === "trainer";

  return (
    <>
      <h1 className="sr-only">לידים</h1>
      <LeadsScreen
        key={activeTab.id}
        leads={typedLeads}
        registeredLeadIds={registeredLeadIds}
        tabs={tabs}
        activeTab={activeTab}
        counts={counts}
        trainers={trainers}
        canManageTabs={canManage}
        today={israelToday()}
      />
    </>
  );
}
