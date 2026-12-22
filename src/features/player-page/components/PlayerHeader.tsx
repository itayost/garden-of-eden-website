import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Profile } from "@/types/database";
import { identityParts, initialsOf } from "../lib/identity";
import { StateChip } from "./PlayerCard";
import { PlayerActions } from "./PlayerActions";

/** Who the trainee is, and the page's actions. */
export function PlayerHeader({
  player,
  branchNames,
  isAdmin,
  hasPlan,
  guardian,
}: {
  player: Profile;
  branchNames: readonly string[];
  isAdmin: boolean;
  hasPlan: boolean;
  guardian: { name: string | null; phone: string } | null;
}) {
  const { main, phone } = identityParts({ ...player, branchNames });
  const name = player.full_name || "משתמש ללא שם";
  return (
    <header className="space-y-2">
      <BackToUsers />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3.5 lg:gap-[18px]">
          <Avatar className="size-[60px] border bg-card lg:size-[76px]">
            <AvatarImage src={player.processed_avatar_url ?? player.avatar_url ?? undefined} alt="" className="object-cover object-top" />
            <AvatarFallback className="bg-card text-lg font-bold lg:text-xl">{initialsOf(player.full_name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="min-w-0 break-words text-2xl font-extrabold leading-tight lg:text-[30px]">{name}</h1>
              {player.deleted_at !== null ? (
                <StateChip tone="danger">נמחק</StateChip>
              ) : player.is_active ? (
                <StateChip tone="done">פעיל</StateChip>
              ) : (
                <StateChip tone="danger">לא פעיל</StateChip>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground lg:text-[15px]">
              {main.join(" · ")}
              {phone && (
                <span className="whitespace-nowrap">
                  {main.length > 0 && " · "}
                  <a href={`tel:${player.phone}`} dir="ltr" className="hover:underline">
                    {phone}
                  </a>
                </span>
              )}
            </p>
          </div>
        </div>
        <PlayerActions
          traineeId={player.id}
          isAdmin={isAdmin}
          hasPlan={hasPlan}
          canViewAs={player.deleted_at === null}
          guardian={guardian}
        />
      </div>
    </header>
  );
}

export function BackToUsers() {
  return (
    <Link
      href="/admin/users"
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground lg:min-h-8"
    >
      <ArrowRight className="size-4" aria-hidden="true" />
      חזרה לרשימה
    </Link>
  );
}
