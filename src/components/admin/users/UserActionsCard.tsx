import { UserDataExportButton } from "@/components/admin/exports/UserDataExportButton";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import type { Profile } from "@/types/database";
import { DeleteUserDialog } from "./DeleteUserDialog";

/** What is kept about the user as a file, and apart from it, deleting them. Admins only. */
export function UserActionsCard({ user, currentUserId }: { user: Profile; currentUserId: string }) {
  return (
    <PlayerCard title="נתונים ומחיקה">
      <div className="space-y-1.5">
        <UserDataExportButton userId={user.id} userName={user.full_name || "משתמש"} />
        <p className="text-[13px] text-muted-foreground">
          קובץ עם הפרטים, השאלונים, המבדקים והסרטונים שנצפו, למי שמבקש לדעת מה שמור עליו
        </p>
      </div>
      <div className="border-t border-forest/10 pt-3">
        <DeleteUserDialog user={user} currentUserId={currentUserId} />
      </div>
    </PlayerCard>
  );
}
