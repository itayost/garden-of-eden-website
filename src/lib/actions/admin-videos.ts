"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { videoSchema, type VideoInput } from "@/lib/validations/video";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { isValidUUID } from "@/lib/validations/common";
import { orderProblem, VIDEO_DAYS } from "@/lib/videos/video-days";

type ActionResult =
  | { success: true; videoId?: string }
  | { error: string; fieldErrors?: Record<string, string[]> };

/** The place after the day's last video. */
async function nextOrderIndex(db: ReturnType<typeof createAdminClient>, day: number): Promise<number> {
  const { data, error } = await db
    .from("workout_videos")
    .select("order_index")
    .eq("day_number", day)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data?.order_index ?? 0) + 1;
}

/**
 * Create a new workout video
 *
 * - Verifies admin or trainer authentication
 * - Validates input with videoSchema
 * - Auto-calculates order_index if not provided
 * - Inserts to workout_videos table
 * - Revalidates admin videos page
 */
export async function createVideoAction(input: VideoInput): Promise<ActionResult> {
  // 1. Verify admin or trainer
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  // 2. Validate input
  const validated = videoSchema.safeParse(input);
  if (!validated.success) {
    return {
      error: "אימות נתונים נכשל",
      fieldErrors: validated.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const adminClient = createAdminClient();

  try {
    // 3. Calculate order_index if not provided
    const orderIndex =
      validated.data.order_index ?? (await nextOrderIndex(adminClient, validated.data.day_number));

    // 4. Insert video
    const { data: video, error: insertError } = await adminClient
      .from("workout_videos")
      .insert({
        title: validated.data.title,
        youtube_url: validated.data.youtube_url,
        day_number: validated.data.day_number,
        day_topic: validated.data.day_topic,
        duration_minutes: validated.data.duration_minutes,
        description: validated.data.description || null,
        order_index: orderIndex,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert video error:", insertError);
      return { error: insertError.message || "שגיאה בהוספת סרטון" };
    }

    // 5. Revalidate
    revalidatePath("/admin/videos");

    return { success: true, videoId: video.id };

  } catch (error) {
    console.error("Create video error:", error);
    return {
      error: error instanceof Error ? error.message : "שגיאה בהוספת סרטון",
    };
  }
}

/**
 * Update an existing workout video
 *
 * - Verifies admin or trainer authentication
 * - Validates videoId format
 * - Validates input with videoSchema
 * - Updates workout_videos where id matches; a changed day puts it last there
 * - Revalidates admin videos page
 */
export async function updateVideoAction(
  videoId: string,
  input: VideoInput
): Promise<ActionResult> {
  // 1. Verify admin or trainer
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  // 2. Validate videoId format
  if (!isValidUUID(videoId)) {
    return { error: "מזהה סרטון לא תקין" };
  }

  // 3. Validate input
  const validated = videoSchema.safeParse(input);
  if (!validated.success) {
    return {
      error: "אימות נתונים נכשל",
      fieldErrors: validated.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const adminClient = createAdminClient();

  try {
    // 4. A video moved to another day goes to the end of it
    const { data: current, error: readError } = await adminClient
      .from("workout_videos")
      .select("day_number")
      .eq("id", videoId)
      .maybeSingle();
    if (readError) {
      console.error("Read video error:", readError);
      return { error: "שגיאה בעדכון סרטון" };
    }
    if (!current) return { error: "הסרטון לא נמצא" };
    const orderIndex =
      current.day_number === validated.data.day_number
        ? validated.data.order_index
        : await nextOrderIndex(adminClient, validated.data.day_number);

    // 5. Update video
    const { error: updateError } = await adminClient
      .from("workout_videos")
      .update({
        title: validated.data.title,
        youtube_url: validated.data.youtube_url,
        day_number: validated.data.day_number,
        day_topic: validated.data.day_topic,
        duration_minutes: validated.data.duration_minutes,
        description: validated.data.description || null,
        order_index: orderIndex,
      })
      .eq("id", videoId);

    if (updateError) {
      console.error("Update video error:", updateError);
      return { error: updateError.message || "שגיאה בעדכון סרטון" };
    }

    // 6. Revalidate
    revalidatePath("/admin/videos");

    return { success: true, videoId };

  } catch (error) {
    console.error("Update video error:", error);
    return {
      error: error instanceof Error ? error.message : "שגיאה בעדכון סרטון",
    };
  }
}

/**
 * Delete a workout video (hard delete)
 *
 * - Verifies admin or trainer authentication
 * - Validates videoId format
 * - Hard deletes from workout_videos
 * - Note: video_progress entries will cascade delete
 * - Revalidates admin videos page
 */
export async function deleteVideoAction(videoId: string): Promise<ActionResult> {
  // 1. Verify admin or trainer
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  // 2. Validate videoId format
  if (!isValidUUID(videoId)) {
    return { error: "מזהה סרטון לא תקין" };
  }

  const adminClient = createAdminClient();

  try {
    // 3. Hard delete video
    // Note: workout_videos don't have deleted_at - this is a hard delete
    // video_progress entries will cascade delete via foreign key
    const { error: deleteError } = await adminClient
      .from("workout_videos")
      .delete()
      .eq("id", videoId);

    if (deleteError) {
      console.error("Delete video error:", deleteError);
      return { error: deleteError.message || "שגיאה במחיקת סרטון" };
    }

    // 4. Revalidate
    revalidatePath("/admin/videos");

    return { success: true };

  } catch (error) {
    console.error("Delete video error:", error);
    return {
      error: error instanceof Error ? error.message : "שגיאה במחיקת סרטון",
    };
  }
}

/**
 * Set the order of one day's videos, the order trainees see them in.
 *
 * - Verifies admin or trainer authentication
 * - Refuses a list that is not the day's videos any more
 * - Writes only the videos whose place changed
 */
export async function reorderVideosAction(day: number, videoIds: string[]): Promise<ActionResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!VIDEO_DAYS.some((known) => known === day) || !Array.isArray(videoIds) || !videoIds.every(isValidUUID)) {
    return { error: "רשימת סרטונים לא תקינה" };
  }

  const adminClient = createAdminClient();
  const { data: current, error: readError } = await adminClient
    .from("workout_videos")
    .select("id, order_index")
    .eq("day_number", day);
  if (readError) {
    console.error("Reorder videos read error:", readError);
    return { error: "שגיאה בסידור הסרטונים" };
  }

  const problem = orderProblem(current.map((video) => video.id), videoIds);
  if (problem) return { error: problem };

  const places = new Map(current.map((video) => [video.id, video.order_index]));
  for (const [index, id] of videoIds.entries()) {
    if (places.get(id) === index + 1) continue;
    const { error } = await adminClient
      .from("workout_videos")
      .update({ order_index: index + 1 })
      .eq("id", id)
      .eq("day_number", day);
    if (error) {
      console.error("Reorder videos error:", error);
      return { error: "שגיאה בסידור הסרטונים" };
    }
  }

  revalidatePath("/admin/videos");
  return { success: true };
}
