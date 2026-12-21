import type { Metadata } from "next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandProgress } from "@/components/ui/brand-progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "סרטונים | Garden of Eden",
};
import { VideoCard } from "@/components/dashboard/VideoCard";
import { Activity, Calendar, Clock, Dumbbell, Move, PersonStanding, Zap } from "lucide-react";
import type { WorkoutVideo, VideoProgress } from "@/types/database";
import { requireSubject } from "@/features/view-as/lib/subject";
import { HubTabs } from "@/components/dashboard/HubTabs";
import { CardIcon, PageHeader } from "@/components/dashboard/home-card";

const dayTopics = [
  { day: 1, topic: "גמישות תנועתיות", icon: Move },
  { day: 2, topic: "יציבות", icon: PersonStanding },
  { day: 3, topic: "תרגילי בטן ליבה", icon: Dumbbell },
  { day: 4, topic: "גמישות פלג גוף עליון", icon: Activity },
  { day: 5, topic: "קוארדינציה", icon: Zap },
];

export default async function VideosPage() {
  const subject = await requireSubject("/dashboard/videos");
  const { db: supabase } = subject;
  const user = { id: subject.userId };

  // Fetch videos and progress
  const [{ data: videos }, { data: progress }] = await Promise.all([
    supabase
      .from("workout_videos")
      .select("*")
      .order("day_number")
      .order("order_index") as unknown as { data: WorkoutVideo[] | null },
    supabase
      .from("video_progress")
      .select("*")
      .eq("user_id", user?.id || "") as unknown as { data: VideoProgress[] | null },
  ]);

  const videosByDay = (videos || []).reduce((acc, video) => {
    if (!acc[video.day_number]) {
      acc[video.day_number] = [];
    }
    acc[video.day_number].push(video);
    return acc;
  }, {} as Record<number, WorkoutVideo[]>);

  const progressMap = (progress || []).reduce((acc, p) => {
    acc[p.video_id] = p;
    return acc;
  }, {} as Record<string, VideoProgress>);

  const totalVideos = videos?.length || 0;
  const watchedVideos = progress?.filter((p) => p.watched).length || 0;

  return (
    <div className="space-y-3">
      <HubTabs />
      <PageHeader
        title="סרטוני תרגילים לבית"
        subtitle="5 ימי אימון שונים - כל יום נושא אחר, 30-40 דקות אימון"
      />

      {/* Progress Overview */}
      <Card className="py-0 text-forest">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <CardIcon icon={Dumbbell} />
              <div>
                <p className="text-sm text-muted-foreground">התקדמות כללית</p>
                <p className="text-xl font-extrabold tabular-nums">
                  {watchedVideos} / {totalVideos} סרטונים
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>30-40 דקות ליום</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>2 סטים × דקה לכל רגל</span>
              </div>
            </div>
          </div>
          {/* Progress bar */}
          <BrandProgress
            value={watchedVideos}
            max={totalVideos}
            className="mt-4"
            label="התקדמות צפייה בסרטונים"
          />
        </CardContent>
      </Card>

      {/* Day Tabs */}
      <Tabs defaultValue="1" className="space-y-3">
        <TabsList className="grid h-auto w-full grid-cols-5 gap-1.5 bg-transparent p-0">
          {dayTopics.map(({ day, icon: DayIcon }) => {
            const dayVideos = videosByDay[day] || [];
            const dayWatched = dayVideos.filter((v) => progressMap[v.id]?.watched).length;
            const isComplete = dayVideos.length > 0 && dayWatched === dayVideos.length;

            return (
              <TabsTrigger
                key={day}
                value={String(day)}
                className="h-auto rounded-xl border border-forest/10 bg-card px-1 py-2.5 text-forest data-[state=active]:border-forest data-[state=active]:bg-forest data-[state=active]:text-brand-lime data-[state=active]:shadow-none"
              >
                <div className="flex flex-col items-center gap-1">
                  <DayIcon className="size-5" aria-hidden="true" />
                  <span className="text-xs font-bold">יום {day}</span>
                  {isComplete && (
                    <span className="rounded-full bg-done px-1.5 text-[10px] font-bold text-done-ink">
                      הושלם
                    </span>
                  )}
                </div>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {dayTopics.map(({ day, topic }) => {
          const dayVideos = videosByDay[day] || [];

          return (
            <TabsContent key={day} value={String(day)} className="space-y-4">
              <Card className="text-forest">
                <CardHeader>
                  <CardTitle className="text-base font-bold">יום {day}: {topic}</CardTitle>
                  <CardDescription>
                    {dayVideos.length} תרגילים • כל תרגיל 2 סטים של דקה לכל רגל
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {dayVideos.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>סרטונים יתווספו בקרוב...</p>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-3">
                      {dayVideos.map((video) => (
                        <VideoCard
                          key={video.id}
                          video={video}
                          watched={progressMap[video.id]?.watched || false}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
