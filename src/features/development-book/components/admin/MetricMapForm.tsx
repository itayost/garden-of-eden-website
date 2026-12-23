"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";
import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MAX_METRIC_PARAMETERS } from "@/lib/validations/book-metric-map";
import { saveMetricParametersAction } from "../../lib/actions/admin-book-metrics";
import { drillCountLabel } from "../../lib/book-tree";
import { byBookOrder, parameterWarnings, type MapParameter, type MetricMapRow } from "../../lib/metric-map";

interface CategoryGroup {
  name: string;
  parameters: MapParameter[];
}

/** The parameters by category, each category where its first parameter falls in the book. */
function groupByCategory(parameters: readonly MapParameter[]): CategoryGroup[] {
  const names = [...new Set(parameters.map((parameter) => parameter.categoryName))];
  return names.map((name) => ({
    name: name || "ללא קטגוריה",
    parameters: parameters.filter((parameter) => parameter.categoryName === name),
  }));
}

interface MetricMapFormProps {
  row: MetricMapRow;
  parameters: readonly MapParameter[];
  onDirty: () => void;
  onClose: () => void;
}

/** Which of the book's parameters train one metric. */
export function MetricMapForm({ row, parameters, onDirty, onClose }: MetricMapFormProps) {
  const router = useRouter();
  const [ids, setIds] = useState(() => row.parameters.map((parameter) => parameter.id));
  const [pending, startTransition] = useTransition();

  const chosen = parameters.filter((parameter) => ids.includes(parameter.id)).sort(byBookOrder);
  const available = groupByCategory(parameters.filter((parameter) => !ids.includes(parameter.id)));
  const full = ids.length >= MAX_METRIC_PARAMETERS;
  const change = (next: string[]) => {
    onDirty();
    setIds(next);
  };

  const save = () =>
    startTransition(async () => {
      const result = await saveMetricParametersAction({ metricKey: row.metricKey, parameterIds: ids });
      if ("error" in result) return void toast.error(result.error);
      toast.success(`המיפוי של ${row.label} נשמר`);
      router.refresh();
      onClose();
    });

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead title={row.label} back="חזרה למיפוי" onClose={onClose} disabled={pending} />
      {chosen.length === 0 ? (
        <p className="text-sm text-muted-foreground">אין פרמטרים. בלי פרמטר אין תרגילים למדד הזה.</p>
      ) : (
        <ul>
          {chosen.map((parameter) => (
            <li key={parameter.id} className="flex items-center gap-2 border-t border-forest/10 py-2">
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block break-words font-bold">{parameter.nameHe}</span>
                <span className="block text-[13px] text-muted-foreground">
                  {[parameter.categoryName, drillCountLabel(parameter.drillCount)].filter(Boolean).join(" · ")}
                </span>
                {parameterWarnings(parameter).map((warning) => (
                  <NeedsLook key={warning} className="flex">
                    {warning}
                  </NeedsLook>
                ))}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="max-lg:size-11"
                disabled={pending}
                onClick={() => change(ids.filter((id) => id !== parameter.id))}
                aria-label={`הסרת ${parameter.nameHe}`}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Select value="" onValueChange={(id) => change([...ids, id])} disabled={pending || full || available.length === 0}>
        <SelectTrigger className="h-11! w-full rounded-xl" aria-label={`הוספת פרמטר ל${row.label}`}>
          <SelectValue placeholder="הוספת פרמטר" />
        </SelectTrigger>
        <SelectContent>
          {available.map((group) => (
            <SelectGroup key={group.name}>
              <SelectLabel>{group.name}</SelectLabel>
              {group.parameters.map((parameter) => (
                <SelectItem key={parameter.id} value={parameter.id}>
                  {parameter.nameHe}
                  {parameter.drillCount === 0 ? " (אין תרגילים)" : ""}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      {full && <p className="text-[13px] text-muted-foreground">אפשר לבחור עד {MAX_METRIC_PARAMETERS} פרמטרים למדד</p>}
      <div className="flex gap-2">
        <Button type="button" variant="brand" size="tap" className="flex-1" onClick={save} disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          שמירה
        </Button>
        <Button type="button" variant="ghost" size="tap" onClick={onClose} disabled={pending}>
          ביטול
        </Button>
      </div>
    </Card>
  );
}
