"use client";

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { RATING_LABELS_HE } from "../lib/config/metric-definitions";

interface RadarStatsChartProps {
  stats: {
    pace: number | null;
    shooting: number | null;
    passing: number | null;
    dribbling: number | null;
    defending: number | null;
    physical: number | null;
  };
  height?: number;
  /** Writes each rating beside its name, gives the longer labels room and drops the scale's own numbers. */
  showValues?: boolean;
}

const STAT_KEYS = ["pace", "shooting", "passing", "dribbling", "defending", "physical"] as const;

export function RadarStatsChart({ stats, height = 300, showValues = false }: RadarStatsChartProps) {
  const data = STAT_KEYS.map((key) => ({
    stat: showValues ? `${RATING_LABELS_HE[key]} ${stats[key] ?? "-"}` : RATING_LABELS_HE[key],
    value: stats[key] ?? 0,
    fullMark: 99,
  }));

  const shape = showValues ? "var(--color-done-ink)" : "var(--color-grass)";

  return (
    <div dir="ltr" style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius={showValues ? "66%" : "80%"} data={data}>
          <PolarGrid />
          <PolarAngleAxis
            dataKey="stat"
            tick={{ fontSize: 12, fill: "var(--foreground)" }}
          />
          <PolarRadiusAxis
            angle={90}
            // To 100 the rings are evenly spaced; to 99 the last one is wider.
            domain={[0, showValues ? 100 : 99]}
            tick={showValues ? false : { fontSize: 10 }}
            axisLine={!showValues}
          />
          <Radar
            name="Stats"
            dataKey="value"
            stroke={shape}
            fill={shape}
            fillOpacity={0.3}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
