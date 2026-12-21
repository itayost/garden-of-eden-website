"use client";

import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { DrillsPanel } from "./DrillsPanel";
import { AgePanel } from "./AgePanel";
import { ParentsPanel } from "./ParentsPanel";
import { VerbalPanel } from "./VerbalPanel";
import { countDoneInParameter } from "@/features/development-book/lib/progress-utils";
import type {
  BookParameterWithChildren,
  AgeGroup,
  DrillProgressMap,
} from "@/features/development-book/lib/types";

interface ParameterAccordionCardProps {
  parameter: BookParameterWithChildren;
  traineeAgeGroup: AgeGroup | null;
  doneMap: DrillProgressMap;
}

export function ParameterAccordionCard({
  parameter,
  traineeAgeGroup,
  doneMap,
}: ParameterAccordionCardProps) {
  const { done: paramDone, total: paramTotal } = countDoneInParameter(parameter, doneMap);

  return (
    <AccordionItem
      value={parameter.id}
      className={cn(
        "rounded-2xl border border-forest/10 bg-card text-forest overflow-hidden",
        "hover:border-forest/25 transition-colors",
        "data-[state=open]:border-forest/25"
      )}
    >
      {/* --- Header --- */}
      <AccordionTrigger className="px-5 py-4 hover:no-underline [&[data-state=open]]:text-foreground group">
        <div className="flex items-center gap-3 text-start flex-1 min-w-0">
          {/* Parameter number badge */}
          {parameter.number !== null && (
            <span
              className={cn(
                "shrink-0 inline-flex items-center justify-center",
                "rounded-lg bg-chip px-2 py-1",
                "text-[10px] font-extrabold text-forest tracking-wider min-w-[36px]"
              )}
            >
              {parameter.number}
            </span>
          )}

          {/* Name + meta */}
          <div className="min-w-0 flex-1">
            <p className="font-bold text-base leading-tight text-forest line-clamp-2">
              {parameter.nameHe}
            </p>
            {(parameter.subtitleHe || parameter.positions.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                {parameter.subtitleHe && (
                  <span className="text-[10px] text-muted-foreground tracking-wide uppercase">
                    {parameter.subtitleHe}
                  </span>
                )}
                {/* Position tags */}
                {!parameter.isAllPositions &&
                  parameter.positions.map((pos) => (
                    <Badge
                      key={pos}
                      variant="outline"
                      className="text-[9px] px-1.5 py-0 border-transparent bg-chip text-forest font-bold"
                    >
                      {pos}
                    </Badge>
                  ))}
                {parameter.isAllPositions && (
                  <Badge
                    variant="outline"
                    className="text-[9px] px-1.5 py-0 border-forest/10 text-muted-foreground font-medium"
                  >
                    כל העמדות
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Per-parameter drill progress badge */}
          {paramTotal > 0 && (
            <span
              className={cn(
                "shrink-0 inline-flex items-center gap-1",
                "rounded-lg px-2 py-1 text-[10px] font-bold tracking-wide",
                paramDone === paramTotal
                  ? "bg-done text-done-ink"
                  : "bg-chip text-muted-foreground"
              )}
            >
              <Check className="h-3 w-3 shrink-0" />
              {paramDone}/{paramTotal}
            </span>
          )}
        </div>
      </AccordionTrigger>

      {/* --- Body --- */}
      <AccordionContent className="px-0 pb-0">
        <div className="border-t border-forest/10">
          <Tabs defaultValue="drills" className="gap-0">
            <TabsList className="w-full rounded-none bg-transparent h-auto p-0 justify-start gap-0 overflow-x-auto scrollbar-hide border-b border-forest/10">
              <TabsTrigger
                value="drills"
                className="rounded-none border-b-2 border-b-transparent text-muted-foreground data-[state=active]:border-b-forest data-[state=active]:bg-transparent data-[state=active]:text-forest data-[state=active]:shadow-none px-4 py-2.5 text-xs font-bold"
              >
                תרגילים
              </TabsTrigger>
              <TabsTrigger
                value="age"
                className="rounded-none border-b-2 border-b-transparent text-muted-foreground data-[state=active]:border-b-forest data-[state=active]:bg-transparent data-[state=active]:text-forest data-[state=active]:shadow-none px-4 py-2.5 text-xs font-bold"
              >
                לפי גיל
              </TabsTrigger>
              <TabsTrigger
                value="parents"
                className="rounded-none border-b-2 border-b-transparent text-muted-foreground data-[state=active]:border-b-forest data-[state=active]:bg-transparent data-[state=active]:text-forest data-[state=active]:shadow-none px-4 py-2.5 text-xs font-bold"
              >
                להורים
              </TabsTrigger>
              <TabsTrigger
                value="verbal"
                className="rounded-none border-b-2 border-b-transparent text-muted-foreground data-[state=active]:border-b-forest data-[state=active]:bg-transparent data-[state=active]:text-forest data-[state=active]:shadow-none px-4 py-2.5 text-xs font-bold"
              >
                בעל פה
              </TabsTrigger>
            </TabsList>

            <TabsContent value="drills" className="p-5">
              <DrillsPanel drills={parameter.drills} doneMap={doneMap} />
            </TabsContent>

            <TabsContent value="age" className="p-5">
              <AgePanel
                ageRows={parameter.ageRows}
                traineeAgeGroup={traineeAgeGroup}
                ageMetricLabel={parameter.ageMetricLabel}
              />
            </TabsContent>

            <TabsContent value="parents" className="p-5">
              <ParentsPanel
                reportTextHe={parameter.reportTextHe}
                reportHighlightHe={parameter.reportHighlightHe}
              />
            </TabsContent>

            <TabsContent value="verbal" className="p-5">
              <VerbalPanel
                verbalTextHe={parameter.verbalTextHe}
                verbalTipHe={parameter.verbalTipHe}
              />
            </TabsContent>
          </Tabs>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
