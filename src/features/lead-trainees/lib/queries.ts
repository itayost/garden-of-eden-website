import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { branchNamesFor, loadBranchOptions, readBranchIdsByProfile } from "@/features/branches/lib/memberships";
import { isInBranchScope, type BranchScope } from "@/lib/branches/branch-scope";
import { typedFrom } from "@/lib/supabase/helpers";
import { readAllPages } from "@/lib/supabase/in-chunks";
import { israelDateStr } from "@/lib/utils/israel-time";
import { traineeOrigin, type TraineeOrigin } from "./origin";
import {
  paidLabel,
  suggestionWindow,
  suggestTrainees,
  wasRegisteredBefore,
  type LinkedTrainee,
  type TraineeChoice,
} from "./rules";

/**
 * Reads of `lead_trainees` with the service role, for callers already gated by
 * verifyAdminOrTrainer. An unlinked row, a staff account and a deleted one are
 * never a link.
 */

const NO_NAME = "ללא שם";
const SEARCH_SHOWN = 8;
const SUGGESTIONS_SHOWN = 3;
const PROFILE = "profile:profiles!lead_trainees_profile_id_fkey!inner";

interface LinkRow {
  linked_by: "phone" | "staff";
  profile: { id: string; full_name: string | null; created_at: string; arbox_paid_training: boolean | null };
}
interface AccountRow {
  id: string;
  full_name: string | null;
  created_at: string;
}
interface Read<Row> {
  data: Row[] | null;
  error: { message: string } | null;
}

/** The tab's leads that have a trainee. A failed read is logged and marks none. */
export async function loadRegisteredLeadIds(db: SupabaseClient, tabId: string): Promise<string[]> {
  const { data, error } = await readAllPages<{ lead_id: string }>(() =>
    typedFrom(db, "lead_trainees")
      .select(`lead_id, profile_id, lead:leads!inner(tab_id), ${PROFILE}(id)`)
      .eq("lead.tab_id", tabId)
      .is("removed_at", null)
      .eq("profile.role", "trainee")
      .is("profile.deleted_at", null)
      .order("lead_id")
      .order("profile_id"),
  );
  if (error) {
    console.error("loadRegisteredLeadIds error:", error);
    return [];
  }
  return [...new Set(data.map((row) => row.lead_id))];
}

export interface LeadTrainees {
  readonly linked: LinkedTrainee[];
  /** Offered only while nobody is linked. */
  readonly suggestions: TraineeChoice[];
}

/** The trainees of a lead, or null when there is no such lead. Throws on a failed read. */
export async function loadLeadTrainees(db: SupabaseClient, leadId: string, scope: BranchScope): Promise<LeadTrainees | null> {
  const [lead, links] = (await Promise.all([
    typedFrom(db, "leads").select("name, created_at").eq("id", leadId).maybeSingle(),
    typedFrom(db, "lead_trainees")
      .select(`linked_by, ${PROFILE}(id, full_name, created_at, arbox_paid_training)`)
      .eq("lead_id", leadId)
      .is("removed_at", null)
      .eq("profile.role", "trainee")
      .is("profile.deleted_at", null)
      .order("created_at")
      .order("profile_id"),
  ])) as [{ data: { name: string; created_at: string } | null; error: { message: string } | null }, Read<LinkRow>];
  if (lead.error) throw new Error(`lead read failed: ${lead.error.message}`);
  if (!lead.data) return null;
  const rows = rowsOf(links, "lead_trainees");
  const { name, created_at: leadCreatedAt } = lead.data;

  if (rows.length === 0) return { linked: [], suggestions: await loadSuggestions(db, { name, createdAt: leadCreatedAt }, scope) };

  const ids = rows.map(({ profile }) => profile.id);
  const [branches, paidOn] = await Promise.all([loadBranchesOf(db, ids), loadLastPaidDays(db, ids)]);
  const linked = rows.map(({ linked_by, profile }): LinkedTrainee => {
    const own = branches(profile.id);
    return {
      profileId: profile.id,
      name: profile.full_name?.trim() || NO_NAME,
      branches: own.names,
      byStaff: linked_by === "staff",
      details: isInBranchScope(scope, own.ids)
        ? {
            registeredBefore: wasRegisteredBefore(profile.created_at, leadCreatedAt),
            paid: paidLabel({ paidOn: paidOn.get(profile.id) ?? null, arboxPaid: profile.arbox_paid_training === true }),
          }
        : null,
    };
  });
  return { linked, suggestions: [] };
}

interface OriginRow {
  lead: {
    id: string;
    name: string;
    created_at: string;
    flow_age_group: string | null;
    flow_team: string | null;
    flow_frequency: string | null;
    tab: { name: string };
    assigned_trainer: { full_name: string | null } | null;
    contacts: { rep: string | null; author: { full_name: string | null } | null }[];
  };
  profile: { created_at: string };
}

/**
 * The leads a trainee came from, the first one first; for a caller who may see
 * the trainee. Throws on a failed read.
 */
export async function loadTraineeOrigins(db: SupabaseClient, traineeId: string): Promise<TraineeOrigin[]> {
  const links = (await typedFrom(db, "lead_trainees")
    .select(
      `lead:leads!inner(id, name, created_at, flow_age_group, flow_team, flow_frequency,
        tab:lead_tabs!leads_tab_id_fkey(name),
        assigned_trainer:profiles!leads_assigned_trainer_id_fkey(full_name),
        contacts:lead_contact_log(rep, author:profiles!lead_contact_log_author_id_fkey(full_name))), ${PROFILE}(created_at)`,
    )
    .eq("profile_id", traineeId)
    .is("removed_at", null)
    .order("created_at", { referencedTable: "lead.contacts" })) as Read<OriginRow>;
  return rowsOf(links, "lead_trainees")
    .toSorted((a, b) => Date.parse(a.lead.created_at) - Date.parse(b.lead.created_at))
    .map(({ lead, profile }) =>
      traineeOrigin(
        {
          id: lead.id,
          name: lead.name,
          createdAt: lead.created_at,
          tabName: lead.tab.name,
          ageGroup: lead.flow_age_group,
          team: lead.flow_team,
          frequency: lead.flow_frequency,
          assignedTo: lead.assigned_trainer?.full_name ?? null,
          contactReps: lead.contacts.map(({ rep, author }) => rep?.trim() || (author?.full_name ?? null)),
        },
        profile.created_at,
      ),
    );
}

/** Trainees in the caller's scope whose name holds the term. Throws on a failed read. */
export async function searchTrainees(db: SupabaseClient, term: string, scope: BranchScope): Promise<TraineeChoice[]> {
  const found = await readAllPages<AccountRow>(() => liveTrainees(db).ilike("full_name", `%${term}%`).order("full_name").order("id"));
  return toChoices(db, rowsOf(found, "profiles"), scope, SEARCH_SHOWN);
}

async function loadSuggestions(
  db: SupabaseClient,
  lead: { name: string; createdAt: string },
  scope: BranchScope,
): Promise<TraineeChoice[]> {
  const { from, to } = suggestionWindow(lead.createdAt);
  const near = await readAllPages<AccountRow>(() => liveTrainees(db).gte("created_at", from).lte("created_at", to).order("id"));
  const accounts = rowsOf(near, "profiles").map((row) => ({ ...row, name: row.full_name, createdAt: row.created_at }));
  return toChoices(db, suggestTrainees(lead, accounts), scope, SUGGESTIONS_SHOWN);
}

const liveTrainees = (db: SupabaseClient) =>
  typedFrom(db, "profiles").select("id, full_name, created_at").eq("role", "trainee").is("deleted_at", null);

/**
 * The first accounts the caller may link, with their branches. The limit comes
 * after the branch check, so other branches never hide one of the caller's.
 */
async function toChoices(
  db: SupabaseClient,
  accounts: readonly AccountRow[],
  scope: BranchScope,
  limit: number,
): Promise<TraineeChoice[]> {
  // Somebody who may see every branch needs no more than what is shown.
  const candidates = scope.kind === "all" ? accounts.slice(0, limit) : accounts;
  if (candidates.length === 0) return [];
  const branches = await loadBranchesOf(db, candidates.map(({ id }) => id));
  return candidates
    .filter(({ id }) => isInBranchScope(scope, branches(id).ids))
    .slice(0, limit)
    .map(({ id, full_name }) => ({ profileId: id, name: full_name?.trim() || NO_NAME, branches: branches(id).names }));
}

async function loadBranchesOf(db: SupabaseClient, profileIds: readonly string[]) {
  const [memberships, options] = await Promise.all([readBranchIdsByProfile(db, profileIds), loadBranchOptions(db)]);
  if (memberships.error) throw new Error(`profile_branches read failed: ${memberships.error.message}`);
  return (profileId: string) => {
    const ids = memberships.data.get(profileId) ?? [];
    return { ids, names: branchNamesFor(ids, options) };
  };
}

/** The Israel day of each trainee's last paid order. A Plan given free is no payment. */
async function loadLastPaidDays(db: SupabaseClient, profileIds: readonly string[]): Promise<Map<string, string>> {
  const orders = (await typedFrom(db, "orders")
    .select("profile_id, paid_at, arbox_purchased_on")
    .in("profile_id", profileIds)
    .eq("status", "paid")
    .gt("amount_ils", 0)
    .not("paid_at", "is", null)) as Read<{ profile_id: string; paid_at: string; arbox_purchased_on: string | null }>;
  return rowsOf(orders, "orders").reduce((days, order) => {
    const day = order.arbox_purchased_on ?? israelDateStr(order.paid_at);
    const last = days.get(order.profile_id);
    return last && last >= day ? days : new Map([...days, [order.profile_id, day]]);
  }, new Map<string, string>());
}

function rowsOf<Row>({ data, error }: Read<Row>, table: string): Row[] {
  if (error) throw new Error(`${table} read failed: ${error.message}`);
  return data ?? [];
}
