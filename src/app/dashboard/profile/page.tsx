import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { ChevronLeft, ShieldCheck, UserCog } from "lucide-react";
import { ProfilePersonalForm } from "@/components/dashboard/profile/ProfilePersonalForm";
import { requireSubject } from "@/features/view-as/lib/subject";

export const metadata: Metadata = {
  title: "פרופיל | Garden of Eden",
};

export default async function DashboardProfilePage() {
  const { profile } = await requireSubject("/dashboard/profile");

  const avatarUrl = profile?.processed_avatar_url ?? profile?.avatar_url ?? null;
  const initial = (profile?.full_name ?? "מ").slice(0, 1);

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest">פרופיל</h1>
        <p className="text-sm text-muted-foreground">
          עדכנו את הפרטים האישיים שלכם
        </p>
      </div>

      {/* The identity that feeds the player card, made visible: this is what
          the avatar and position on the FIFA card come from. */}
      <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-l from-forest to-forest-light px-4 py-4 text-cream">
        <Avatar className="h-16 w-16 border-2 border-gold/60">
          {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
          <AvatarFallback className="bg-gold/20 text-xl text-gold-light">
            {initial}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-display text-xl">
            {profile?.full_name ?? "מתאמן"}
          </p>
          <p className="text-xs text-cream/70">
            {profile?.position
              ? `עמדה: ${profile.position} · מזין את כרטיס השחקן שלך`
              : "הפרטים כאן מזינים את כרטיס השחקן שלך"}
          </p>
        </div>
      </div>

      <Card className="rounded-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-forest">
              <UserCog className="h-5 w-5 text-gold-light" />
            </div>
            <div>
              <CardTitle className="text-lg">פרטים אישיים</CardTitle>
              <CardDescription>תאריך לידה ועמדה מועדפת</CardDescription>
            </div>
          </div>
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
        className="flex items-center gap-3 rounded-2xl border border-forest/10 bg-white px-4 py-3 transition-colors hover:bg-forest/5"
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
