"use client";

import { useEffect, type ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink } from "lucide-react";
import { useForm, useWatch, type ControllerRenderProps } from "react-hook-form";
import { toast } from "sonner";
import { PanelButtons } from "@/components/admin/lists/PanelButtons";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { Card } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useServerAct } from "@/hooks/useServerAct";
import { createVideoAction, updateVideoAction } from "@/lib/actions/admin-videos";
import { getYouTubeId } from "@/lib/utils/youtube";
import { getDayTopicSuggestion, videoFormSchema, type VideoFormInput } from "@/lib/validations/video";
import { topicForDay, VIDEO_DAYS } from "@/lib/videos/video-days";
import type { WorkoutVideo } from "@/types/database";
import { VideoThumb } from "./VideoThumb";

const FIELD_CLASS = "h-11 rounded-xl";

interface VideoFormProps {
  /** Null for a new video. */
  video: WorkoutVideo | null;
  /** The day a new video starts on. */
  startDay: number;
  onDirty: (dirty: boolean) => void;
  onClose: () => void;
}

/** A video's details beside the list; its place in the day is set on the list itself. */
export function VideoForm({ video, startDay, onDirty, onClose }: VideoFormProps) {
  const { busy, run } = useServerAct();
  const form = useForm<VideoFormInput>({
    resolver: zodResolver(videoFormSchema),
    defaultValues: {
      title: video?.title ?? "",
      youtube_url: video?.youtube_url ?? "",
      day_number: video?.day_number ?? startDay,
      day_topic: video?.day_topic ?? getDayTopicSuggestion(startDay),
      duration_minutes: video?.duration_minutes ?? 1,
      description: video?.description ?? "",
    },
  });
  const { control, formState, getValues, setValue, setError } = form;
  const url = useWatch({ control, name: "youtube_url" });

  const { isDirty } = formState;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);

  const changeDay = (day: number) => {
    const topic = topicForDay(getValues("day_topic"), getValues("day_number"), day);
    setValue("day_number", day, { shouldDirty: true });
    setValue("day_topic", topic, { shouldDirty: true });
  };

  const save = form.handleSubmit((values) =>
    run(
      async () => {
        const result = video ? await updateVideoAction(video.id, values) : await createVideoAction(values);
        if ("error" in result) {
          for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
            setError(field as keyof VideoFormInput, { message: messages[0] });
          }
        }
        return result;
      },
      () => {
        toast.success(video ? "הסרטון עודכן" : "הסרטון נוסף");
        onClose();
      },
    ),
  );

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead title={video?.title ?? "סרטון חדש"} back="חזרה לסרטונים" onClose={onClose} disabled={busy} />
      <Form {...form}>
        <form onSubmit={save} className="space-y-4" noValidate>
          <Preview url={url} />
          <Field name="youtube_url" label="קישור ליוטיוב">
            {(field) => <Input {...field} type="url" dir="ltr" placeholder="https://youtu.be/..." disabled={busy} className={FIELD_CLASS} />}
          </Field>
          <Field name="title" label="שם הסרטון">
            {(field) => <Input {...field} disabled={busy} className={FIELD_CLASS} />}
          </Field>
          <div className="grid grid-cols-2 items-start gap-3">
            <FormField
              control={control}
              name="day_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>יום</FormLabel>
                  <Select dir="rtl" value={String(field.value)} onValueChange={(value) => changeDay(Number(value))} disabled={busy}>
                    <FormControl>
                      <SelectTrigger className="w-full rounded-xl shadow-none data-[size=default]:h-11">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {VIDEO_DAYS.map((day) => (
                        <SelectItem key={day} value={String(day)}>
                          יום {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Field name="duration_minutes" label="דקות">
              {(field) => (
                <Input
                  {...field}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={120}
                  value={field.value ?? ""}
                  onChange={(event) => field.onChange(event.target.value === "" ? undefined : Number(event.target.value))}
                  disabled={busy}
                  className={FIELD_CLASS}
                />
              )}
            </Field>
          </div>
          <Field name="day_topic" label="נושא היום">
            {(field) => <Input {...field} disabled={busy} className={FIELD_CLASS} />}
          </Field>
          <Field name="description" label="תיאור (לא חובה)">
            {(field) => <Textarea {...field} rows={3} disabled={busy} className="rounded-xl" />}
          </Field>
          <PanelButtons label={video ? "שמירה" : "הוספת הסרטון"} busy={busy} onCancel={onClose} />
        </form>
      </Form>
    </Card>
  );
}

/** The video's picture, opening it on YouTube once the link is one. */
function Preview({ url }: { url: string }) {
  const thumb = <VideoThumb url={url} large className="w-full rounded-xl" />;
  const videoId = getYouTubeId(url);
  if (videoId === null) return thumb;
  return (
    <a
      href={`https://www.youtube.com/watch?v=${videoId}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="פתיחת הסרטון ביוטיוב, בחלון חדש"
      className="relative block rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {thumb}
      <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-1 text-[13px] font-semibold text-white" aria-hidden="true">
        <ExternalLink className="size-3.5" />
        ביוטיוב
      </span>
    </a>
  );
}

type FieldName = "youtube_url" | "title" | "duration_minutes" | "day_topic" | "description";

/** A labelled field with its problem under it. */
function Field<N extends FieldName>({
  name,
  label,
  children,
}: {
  name: N;
  label: string;
  children: (field: ControllerRenderProps<VideoFormInput, N>) => ReactElement;
}) {
  return (
    <FormField<VideoFormInput, N>
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>{children(field)}</FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
