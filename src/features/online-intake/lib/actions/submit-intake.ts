"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { ONLINE_INTAKE } from "../../../../../content/online-intake";
import { trackForUser } from "@/features/branches/lib/track";
import { checkRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/current-user";
import { israelDateStr } from "@/lib/utils/israel-time";
import { parseAnswers } from "../answers";
import { doctorReasons } from "../doctor";
import { trainsOnline } from "@/lib/branches/track";
import { effectiveBirthdate, signatureProblem } from "../signature";
import { intakeWrites } from "../writes";

export interface SubmitIntakeInput {
  answers: unknown;
  playerName: string;
  parentName: string;
}

export type SubmitIntakeResult =
  | { ok: true }
  | { error: string; questionId?: string };

const RPC_ERRORS: Readonly<Record<string, string>> = {
  already_sent: "השאלון כבר נשלח",
  not_trainee: "השאלון מיועד למתאמנים בלבד",
};

/**
 * The trainee sends the intake once. Everything the browser sent is checked
 * again here (parseAnswers, the signatures), and submit_online_intake writes
 * the intake and what it fills elsewhere in one transaction. A staff member
 * viewing as the player cannot send it: the middleware refuses writes in a
 * view, and this reads the signed-in user, never the viewed one.
 */
export async function submitOnlineIntakeAction(input: SubmitIntakeInput): Promise<SubmitIntakeResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "צריך להתחבר מחדש" };
  const limit = await checkRateLimit(user.id, "general");
  if (limit.rateLimited) return { error: "יותר מדי ניסיונות, נסו שוב בעוד דקה" };

  const db = createAdminClient();
  const [{ data: profile, error: profileError }, track] = await Promise.all([
    db.from("profiles").select("role, birthdate, deleted_at").eq("id", user.id).maybeSingle(),
    trackForUser(user.id),
  ]);
  if (profileError) {
    console.error("submitOnlineIntakeAction profile read failed:", profileError.message);
    return { error: "שגיאה בשליחה. נסו שוב." };
  }
  if (!profile || profile.role !== "trainee" || profile.deleted_at !== null) return { error: RPC_ERRORS.not_trainee };
  if (!trainsOnline(track)) return { error: "השאלון מיועד למתאמני אונליין" };

  const today = israelDateStr(new Date());
  const parsed = parseAnswers(ONLINE_INTAKE, input.answers, { hasBirthdate: profile.birthdate !== null, today });
  if ("problem" in parsed) return { error: parsed.problem.message, questionId: parsed.problem.questionId };
  const { answers } = parsed;

  const birthdate = effectiveBirthdate(profile.birthdate, answers);
  const signature = { playerName: input.playerName?.trim() ?? "", parentName: input.parentName?.trim() ?? "" };
  const signedProblem = signatureProblem(signature, birthdate, today);
  if (signedProblem) return { error: signedProblem };

  const reasons = doctorReasons(answers);
  // submit_online_intake is not in the generated types until db:types runs after its migration.
  const { error } = await (db as unknown as SupabaseClient).rpc("submit_online_intake", {
    p_trainee: user.id,
    p_version: ONLINE_INTAKE.version,
    p_answers: answers,
    p_doctor_reasons: reasons,
    p_player_signature: signature.playerName,
    p_parent_signature: signature.parentName === "" ? null : signature.parentName,
    p_writes: intakeWrites(answers, today),
  });
  if (error) {
    const known = Object.keys(RPC_ERRORS).find((code) => error.message.includes(code));
    if (known) return { error: RPC_ERRORS[known] };
    console.error("submitOnlineIntakeAction failed:", error.message);
    return { error: "שגיאה בשליחה. נסו שוב." };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
