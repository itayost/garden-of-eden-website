import Link from "next/link";
import { CalendarCheck, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
import { hebrewWeekday } from "@/lib/utils/date";
import { shortDate } from "@/lib/utils/iso-date";
import type { MyBooking } from "../lib/actions/schedule";

/** The next booked training on the home page, or the nudge to book one. */
export function NextTrainingCard({ next }: { next: MyBooking | null }) {
  return (
    <HomeCard>
      <HomeCardHeading
        icon={next ? CalendarCheck : CalendarPlus}
        as="p"
        title={next ? "האימון הבא" : "עדיין לא נרשמת לאימון השבוע"}
        subtitle={
          next
            ? `${hebrewWeekday(next.date)} ${shortDate(next.date)} · ${next.time}${next.location ? ` · ${next.location}` : ""}`
            : "בחרו יום ושעה שנוחים לכם"
        }
        end={
          <Button asChild variant={next ? "soft" : "brand"} size="tap" className="shrink-0">
            <Link href="/dashboard/schedule">{next ? "כל האימונים" : "להרשמה"}</Link>
          </Button>
        }
      />
    </HomeCard>
  );
}
