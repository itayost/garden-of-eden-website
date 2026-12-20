import { Brain, ExternalLink } from "lucide-react";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
import { Button } from "@/components/ui/button";

// Public Google Drive folder ("anyone with the link can view") holding
// recordings of past mental zoom sessions. The ?hl=he tracking param from the
// original share link is intentionally omitted.
const MENTAL_RECORDINGS_DRIVE_URL =
  "https://drive.google.com/drive/folders/1Pl8dGFPfqHY-wZ-AKVdgtuvzhZ4n4WzK";

export function MentalRecordingsCard() {
  return (
    <HomeCard>
      <HomeCardHeading
        icon={Brain}
        title="הקלטות מפגשי מנטל"
        subtitle="צפו בהקלטות ממפגשי הזום הקודמים בנושא מנטליות"
      />
      <Button asChild variant="soft" size="tap" className="self-start">
        <a
          href={MENTAL_RECORDINGS_DRIVE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="לצפייה בהקלטות (נפתח בכרטיסייה חדשה)"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          לצפייה בהקלטות
        </a>
      </Button>
    </HomeCard>
  );
}
