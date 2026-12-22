"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { LinkedTrainee } from "../lib/rules";

interface LinkedTraineeRowProps {
  readonly trainee: LinkedTrainee;
  readonly busy: boolean;
  readonly onUnlink: () => void;
}

/** One linked trainee. Staff outside the trainee's branch see the name and branch only. */
export function LinkedTraineeRow({ trainee, busy, onUnlink }: LinkedTraineeRowProps) {
  const { profileId, name, branches, byStaff, details } = trainee;
  const facts = [
    branches.join(", ") || "ללא סניף",
    ...(details ? [details.registeredBefore ? "היה רשום לפני הליד" : "נרשם אחרי הליד", details.paid] : []),
    byStaff ? "קושר ידנית" : "קושר לפי טלפון",
  ];
  return (
    <li className="flex items-center gap-2 py-2">
      <div className="min-w-0 flex-1">
        {details ? (
          <Link href={`/admin/users/${profileId}`} className="font-medium underline-offset-4 hover:underline">
            {name}
          </Link>
        ) : (
          <span className="font-medium">{name}</span>
        )}
        <p className="text-xs text-muted-foreground">{facts.join(" · ")}</p>
      </div>
      {details && (
        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onUnlink} aria-label={`ניתוק ${name} מהליד`}>
          ניתוק
        </Button>
      )}
    </li>
  );
}
