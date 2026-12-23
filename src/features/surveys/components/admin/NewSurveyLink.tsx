"use client";

import Link from "next/link";
import { Plus } from "lucide-react";

import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";

/** The Surveys list's one lime action, in the top bar. */
export function NewSurveyLink({ href }: { href: string }) {
  return (
    <TopBarActions>
      <Button asChild variant="brand" className={TOP_BAR_BUTTON_CLASS}>
        <Link href={href}>
          <Plus aria-hidden="true" />
          סקר חדש
        </Link>
      </Button>
    </TopBarActions>
  );
}
