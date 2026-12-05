import { Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { getViewAs } from "@/features/view-as/lib/session";

/**
 * The security page manages the signed-in account's own two-factor login
 * from the browser. In a view as player that account is the staff member's,
 * so the page is not shown there.
 */
export default async function SecuritySettingsLayout({ children }: { children: React.ReactNode }) {
  if (!(await getViewAs())) return children;
  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardContent className="flex items-start gap-3 py-6">
          <Lock className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <h1 className="font-semibold">אבטחה והתחברות</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              בעמוד הזה השחקן מנהל את אימות הכניסה שלו. במצב צפייה הוא לא מוצג.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
