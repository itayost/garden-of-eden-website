import type { Metadata } from "next";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { ChevronLeft, ShieldCheck, UserCog } from "lucide-react";
import { ProfilePersonalForm } from "@/components/dashboard/profile/ProfilePersonalForm";
import { requireSubject } from "@/features/view-as/lib/subject";
import { HomeCardHeading, PageHeader } from "@/components/dashboard/home-card";

export const metadata: Metadata = {
  title: "פרופיל | Garden of Eden",
};

export default async function DashboardProfilePage() {
  const { profile } = await requireSubject("/dashboard/profile");

  const avatarUrl = profile?.processed_avatar_url ?? profile?.avatar_url ?? null;
  const initial = (profile?.full_name ?? "מ").slice(0, 1);

  return (
    <div className="mx-auto max-w-lg space-y-3">
      <PageHeader title="פרופיל" subtitle="עדכנו את הפרטים האישיים שלכם" />

      {/* Who the trainee is: name, photo and the position the book's drills
          and the coaches' goals are picked by. */}
      <div className="flex items-center gap-4 rounded-2xl border border-forest/10 bg-card p-4 text-forest">
        <Avatar className="h-16 w-16 border border-forest/10">
          {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
          <AvatarFallback className="bg-chip text-xl font-extrabold text-forest">
            {initial}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-lg font-extrabold">
            {profile?.full_name ?? "מתאמן"}
          </p>
          <p className="text-sm text-muted-foreground">
            {profile?.position
              ? `עמדה: ${profile.position}`
              : "עוד לא בחרתם עמדה מועדפת"}
          </p>
        </div>
      </div>

      <Card className="text-forest">
        <CardHeader>
          <HomeCardHeading icon={UserCog} title="פרטים אישיים" subtitle="תאריך לידה ועמדה מועדפת" />
        </CardHeader>
        <CardContent>
          <ProfilePersonalForm
            initialBirthdate={profile?.birthdate ?? null}
            initialPosition={profile?.position ?? null}
          />
        </CardContent>
      </Card>

      {/* The security page had no way in from the trainee menu. */}
      <Link
        href="/dashboard/settings/security"
        className="flex items-center gap-3 rounded-2xl border border-forest/10 bg-card p-4 transition-colors hover:bg-forest/5"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-chip">
          <ShieldCheck className="size-5 text-forest" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-forest">אבטחה והתחברות</span>
          <span className="block text-xs text-muted-foreground">אימות הכניסה לחשבון</span>
        </span>
        <ChevronLeft className="size-4 text-muted-foreground" aria-hidden="true" />
      </Link>
    </div>
  );
}
