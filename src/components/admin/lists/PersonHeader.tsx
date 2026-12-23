import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initialsOf } from "@/features/player-page/lib/identity";
import type { Profile } from "@/types/database";
import { BackLink } from "./BackLink";

interface PersonHeaderProps {
  person: Pick<Profile, "full_name" | "avatar_url" | "processed_avatar_url">;
  back: { href: string; label: string };
  /** One line under the name. */
  subtitle?: React.ReactNode;
  /** The page's buttons; a full row under the name on a phone. */
  actions?: React.ReactNode;
}

/** The top of a page about one trainee's records: whose they are, and what can be done. */
export function PersonHeader({ person, back, subtitle, actions }: PersonHeaderProps) {
  return (
    <header className="space-y-2">
      <BackLink href={back.href}>{back.label}</BackLink>
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar className="size-[52px] border bg-card lg:size-16">
            <AvatarImage
              src={person.processed_avatar_url ?? person.avatar_url ?? undefined}
              alt=""
              className="object-cover object-top"
            />
            <AvatarFallback className="bg-card text-lg font-bold">{initialsOf(person.full_name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-extrabold leading-tight lg:text-[30px]">
              {person.full_name || "ללא שם"}
            </h1>
            {subtitle && <p className="mt-0.5 text-sm text-muted-foreground lg:text-[15px]">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
