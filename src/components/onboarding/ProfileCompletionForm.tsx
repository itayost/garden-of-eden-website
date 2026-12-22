"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { onboardingSchema, type OnboardingData } from "@/lib/validations/profile";
import { completeOnboardingAction } from "@/lib/actions/complete-onboarding";
import { POSITIONS, POSITION_LABELS_HE } from "@/types/player-stats";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CardIcon, HomeCard, PageHeader } from "@/components/dashboard/home-card";
import { Loader2, ArrowLeft, UserRound } from "lucide-react";
import { toast } from "sonner";

interface ProfileCompletionFormProps {
  fullName: string;
  initialData?: {
    birthdate?: string | null;
    position?: string | null;
  };
}

export function ProfileCompletionForm({
  fullName,
  initialData,
}: ProfileCompletionFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const form = useForm<OnboardingData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      full_name: fullName || "",
      birthdate: initialData?.birthdate || "",
      position:
        (initialData?.position as OnboardingData["position"]) || undefined,
    },
  });

  const onSubmit = async (data: OnboardingData) => {
    setLoading(true);

    try {
      const result = await completeOnboardingAction({
        full_name: data.full_name,
        birthdate: data.birthdate,
        position: data.position || null,
      });

      if (result.error) {
        toast.error(result.error);
        setLoading(false);
        return;
      }

      toast.success("!בואו נתחיל");
      // The dashboard layout reads profile_completed on the server; replace so
      // Back does not return here, refresh so no cached tree survives.
      router.replace("/dashboard");
      router.refresh();
    } catch {
      toast.error("שגיאה בשמירת הפרופיל. נסה שוב.");
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={fullName ? `ברוך הבא, ${fullName}!` : "!ברוך הבא"}
        subtitle="עוד רגע ואתה מוכן להתחיל באימונים"
      />

      <HomeCard className="gap-5 p-5">
        <div className="flex items-center gap-3">
          <CardIcon icon={UserRound} />
          <p className="text-base font-bold">כמה פרטים עליך</p>
        </div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="full_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>שם מלא</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="הכנס את שמך המלא"
                      disabled={loading}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="birthdate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>תאריך לידה</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      disabled={loading}
                      max={new Date().toISOString().split("T")[0]}
                      className="w-full max-w-full"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>משמש לחישוב קבוצת גיל</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="position"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>עמדה מועדפת</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value || undefined}
                    disabled={loading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="בחר עמדה (לא חובה)" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {POSITIONS.map((pos) => (
                        <SelectItem key={pos} value={pos}>
                          {POSITION_LABELS_HE[pos]} ({pos})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    העמדה שאתה משחק בה בדרך כלל
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              variant="brand"
              size="tap"
              className="w-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  שומר...
                </>
              ) : (
                <>
                  בואו נתחיל
                  <ArrowLeft className="size-5" />
                </>
              )}
            </Button>
          </form>
        </Form>
      </HomeCard>
    </div>
  );
}
