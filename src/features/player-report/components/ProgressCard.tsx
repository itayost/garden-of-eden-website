"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { shortDate } from "@/lib/utils/iso-date";
import { plotPoints, type ProgressGroup, type ProgressSeries } from "../lib/utils/progress-series";

/** How one test, or the overall rating, moved over the last assessments. */
export function ProgressCard({ groups }: { groups: readonly ProgressGroup[] }) {
  const all = groups.flatMap((group) => group.series);
  const [key, setKey] = useState(all[0]?.key ?? "");
  const shown = all.find((series) => series.key === key) ?? all[0];
  if (!shown) return null;

  const better = shown.lowerIsBetter ? "ככל שהקו עולה, מהיר יותר" : "ככל שהקו עולה, גבוה יותר";
  return (
    <PlayerCard
      title="התקדמות"
      end={
        <Select dir="rtl" value={shown.key} onValueChange={setKey}>
          <SelectTrigger aria-label="מה להציג" className="h-11 max-w-44 rounded-xl border-forest/15 bg-card shadow-none lg:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {groups.map((group) => (
              <SelectGroup key={group.title}>
                <SelectLabel>{group.title}</SelectLabel>
                {group.series.map((series) => (
                  <SelectItem key={series.key} value={series.key}>
                    {series.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      }
    >
      <Line series={shown} />
      <p className="text-[13.5px] text-muted-foreground">
        {[shown.label, shown.unit].filter(Boolean).join(", ")}. {better}.
      </p>
    </PlayerCard>
  );
}

const WIDTH = 300;
const HEIGHT = 130;
const SIDE = 24;
const TOP = 26;
const BOTTOM = 34;

/** The oldest assessment is on the right, as Hebrew reads. */
function Line({ series }: { series: ProgressSeries }) {
  const points = plotPoints(series).map((point) => ({
    ...point,
    left: WIDTH - SIDE - point.x * (WIDTH - 2 * SIDE),
    top: TOP + point.y * (HEIGHT - TOP - BOTTOM),
  }));
  const spoken = series.points.map((point) => `${shortDate(point.day)}: ${point.value}`).join(", ");
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={`${series.label}. ${spoken}`}>
      <polyline
        points={points.map((point) => `${point.left},${point.top}`).join(" ")}
        fill="none"
        className="stroke-forest"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {points.map((point, index) => (
        <g key={`${point.day}-${index}`} textAnchor="middle">
          <circle
            cx={point.left}
            cy={point.top}
            r={index === points.length - 1 ? 5 : 3.5}
            className={index === points.length - 1 ? "fill-forest" : "fill-card stroke-forest"}
            strokeWidth={2}
          />
          <text x={point.left} y={point.top - 11} className="fill-foreground text-[12px] font-bold">
            {point.value}
          </text>
          <text x={point.left} y={HEIGHT - 8} className="fill-muted-foreground text-[11.5px]">
            {shortDate(point.day)}
          </text>
        </g>
      ))}
    </svg>
  );
}
