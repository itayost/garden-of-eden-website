import type { UserRole } from "@/types/database";
import { getTraineeMeasurements } from "@/features/nutrition/lib/actions/get-trainee-measurements";
import { israelToday } from "@/lib/utils/tasks";
import { MeasurementsTable } from "./MeasurementsTable";

interface MeasurementsCardProps {
  userId: string;
  dateOfBirth: string | null;
  currentUserRole: UserRole;
}

export async function MeasurementsCard({ userId, dateOfBirth, currentUserRole }: MeasurementsCardProps) {
  return (
    <MeasurementsTable
      userId={userId}
      measurements={await getTraineeMeasurements(userId)}
      dateOfBirth={dateOfBirth}
      today={israelToday()}
      canDelete={currentUserRole === "admin"}
    />
  );
}
