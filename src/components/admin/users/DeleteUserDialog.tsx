"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { softDeleteUserAction } from "@/lib/actions/admin-users";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import type { Profile } from "@/types/database";

interface DeleteUserDialogProps {
  user: Profile;
  currentUserId: string;
  trigger?: React.ReactNode;
}

export function DeleteUserDialog({ user, currentUserId, trigger }: DeleteUserDialogProps) {
  const router = useRouter();
  const isSelf = user.id === currentUserId;

  return (
    <DeleteConfirmDialog
      title={`מחיקת ${user.full_name || "המשתמש"}`}
      description="המשתמש ייעלם מהרשימות ולא יוכל להיכנס לאתר. הנתונים נשמרים, אבל אין כפתור שמחזיר אותו."
      confirmLabel="מחיקה"
      loadingLabel="מוחק..."
      successMessage="המשתמש נמחק בהצלחה"
      errorMessage="שגיאה במחיקת המשתמש"
      onDelete={() => softDeleteUserAction(user.id)}
      onSuccess={() => {
        router.push("/admin/users");
        router.refresh();
      }}
      disabled={isSelf}
      trigger={trigger || (
        <Button
          variant="outline"
          size="tap"
          className="text-destructive hover:text-destructive lg:h-9 lg:rounded-md"
          disabled={isSelf}
        >
          <Trash2 aria-hidden="true" />
          מחיקת משתמש
        </Button>
      )}
    />
  );
}
