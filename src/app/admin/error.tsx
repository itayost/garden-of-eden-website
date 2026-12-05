"use client";

import { useEffect, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Every staff page that throws lands here. It says what happened in plain
 * words, retries the same page (a server read again, not only a re-render),
 * and offers the way home only from a page that is not home already.
 */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const onHome = pathname === "/admin";

  useEffect(() => {
    console.error("[admin] page error:", error);
  }, [error]);

  const retry = () =>
    start(() => {
      router.refresh();
      reset();
    });

  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div role="alert" className="flex w-full max-w-md flex-col items-center gap-4 rounded-xl border bg-card p-6 text-center">
        <div className="rounded-full bg-destructive/10 p-3">
          <AlertTriangle className="size-6 text-destructive" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-xl font-semibold">{onHome ? "דף הבית לא נטען" : "הדף לא נטען"}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            משהו נכשל בקריאת הנתונים. לרוב זו תקלת חיבור רגעית, וניסיון נוסף מסדר אותה.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={retry} disabled={pending}>
            <RefreshCw className={cn("size-4", pending && "animate-spin")} aria-hidden="true" />
            {pending ? "טוען שוב" : "נסו שוב"}
          </Button>
          {!onHome && (
            <Button variant="outline" asChild>
              <Link href="/admin">לדף הבית</Link>
            </Button>
          )}
        </div>
        {error.digest && (
          <p className="text-xs text-muted-foreground">
            אם זה חוזר, שלחו למנהל המערכת את הקוד: <span dir="ltr" className="font-mono">{error.digest}</span>
          </p>
        )}
      </div>
    </div>
  );
}
