import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
import type { MissedYouLink } from "../../lib/missed-you-link";

interface MissedYouCardProps {
  /** Null when the profile has no name. */
  firstName: string | null;
  /** Where the card sends the Trainee next, from `missedYouLink()`; null shows no button. */
  link: MissedYouLink | null;
}

/** "התגעגענו" on the dashboard, for a week with no training after a recent one. */
export function MissedYouCard({ firstName, link }: MissedYouCardProps) {
  return (
    <HomeCard>
      <HomeCardHeading
        icon={Heart}
        title={firstName ? `התגעגענו אליך, ${firstName}!` : "התגעגענו אליך!"}
        subtitle="מחכים לראות אותך באימון הבא"
      />
      {link && (
        <Button asChild variant="brand" size="tap" className="self-start">
          <Link href={link.href}>{link.label}</Link>
        </Button>
      )}
    </HomeCard>
  );
}
