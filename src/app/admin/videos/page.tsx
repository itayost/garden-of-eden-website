import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AttentionNote } from "@/components/admin/lists/AttentionNote";
import { VideosClient } from "@/components/admin/videos/VideosClient";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "ניהול סרטונים | Garden of Eden",
};

export default async function AdminVideosPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) redirect("/admin");

  const supabase = await createClient();
  const [{ data: videos, error }, params] = await Promise.all([
    supabase.from("workout_videos").select("*").order("day_number").order("order_index").order("id"),
    searchParams,
  ]);
  if (error) console.error("Failed to fetch videos:", error);

  return (
    <>
      <h1 className="sr-only">ניהול סרטונים</h1>
      {error ? (
        <AttentionNote role="alert" title="הסרטונים לא נטענו">
          רעננו את הדף. אם זה חוזר, נסו שוב בעוד כמה דקות.
        </AttentionNote>
      ) : (
        <VideosClient videos={videos} startNew={params.new === "1"} />
      )}
    </>
  );
}
