"use client";

import { useId, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface SelectFilter {
  kind: "select";
  key: string;
  label: string;
  value: string;
  /** The value that filters nothing. */
  all: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}

interface DateFilter {
  kind: "date";
  key: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

interface ToggleFilter {
  kind: "toggle";
  key: string;
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export type ListFilter = SelectFilter | DateFilter | ToggleFilter;

const isOn = (filter: ListFilter) => {
  if (filter.kind === "toggle") return filter.value;
  return filter.kind === "select" ? filter.value !== filter.all : filter.value !== "";
};

const clearFilter = (filter: ListFilter) => {
  if (filter.kind === "toggle") filter.onChange(false);
  else filter.onChange(filter.kind === "select" ? filter.all : "");
};

interface FilterBarProps {
  search: string;
  /** Called 300ms after the typing stops. */
  onSearchChange: (value: string) => void;
  searchLabel?: string;
  filters: readonly ListFilter[];
  /** Shown beside the search on every screen, such as the month. */
  children?: React.ReactNode;
  /** Last in the line, such as a phone's "..." menu. */
  after?: React.ReactNode;
  /** Names what the phone's "הצגה" button shows: "64 שחקנים". */
  resultLabel?: string;
  /** Offers "ניקוי" in the line on a computer too, while a filter is on. */
  clearable?: boolean;
  className?: string;
}

/**
 * A list's search and filters: in one line on a computer; on a phone the
 * filters wait behind one button, which carries a dot while any is on.
 */
export function FilterBar({
  search,
  onSearchChange,
  searchLabel = "חיפוש לפי שם",
  filters,
  children,
  after,
  resultLabel,
  clearable,
  className,
}: FilterBarProps) {
  const [text, setText] = useState(search);
  const [sent, setSent] = useState(search);
  const [shown, setShown] = useState(search);
  // The search changed, and not by this field (back button, a cleared filter): show it.
  if (search !== shown) {
    setShown(search);
    if (search !== sent) setText(search);
  }
  const send = useDebouncedCallback((value: string) => {
    setSent(value);
    onSearchChange(value);
  }, 300);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div className="relative min-w-0 flex-1 lg:max-w-48 lg:basis-36">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            send(e.target.value);
          }}
          placeholder={searchLabel}
          aria-label={searchLabel}
          className="h-11 rounded-xl border-forest/15 bg-card ps-9 lg:h-10"
        />
      </div>
      {children}
      <Filters filters={filters} resultLabel={resultLabel} clearable={clearable} />
      {after}
    </div>
  );
}

/** The filters alone, for a page with no search: in line on a computer, behind one button on a phone. */
export function Filters({
  filters,
  resultLabel,
  clearable = false,
}: Pick<FilterBarProps, "filters" | "resultLabel" | "clearable">) {
  const [open, setOpen] = useState(false);
  if (filters.length === 0) return null;
  const on = filters.filter(isOn);
  const clear = () => on.forEach(clearFilter);

  return (
    <>
      <div className="hidden flex-wrap items-center gap-2 lg:flex">
        {filters.map((filter) => (
          <InlineFilter key={filter.key} filter={filter} />
        ))}
        {clearable && on.length > 0 && (
          <Button type="button" variant="ghost" className="h-10 rounded-xl px-3 text-muted-foreground" onClick={clear}>
            ניקוי
          </Button>
        )}
      </div>
      <Button
        type="button"
        variant="outline"
        size="tap"
        className="relative w-11 px-0 has-[>svg]:px-0 lg:hidden"
        onClick={() => setOpen(true)}
        aria-label={on.length > 0 ? `סינון, ${on.length} פעילים` : "סינון"}
      >
        <SlidersHorizontal aria-hidden="true" />
        {on.length > 0 && (
          <span className="absolute -end-1 -top-1 size-3 rounded-full bg-forest ring-2 ring-background" aria-hidden="true" />
        )}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-start">סינון</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {filters.map((filter) => (
              <StackedFilter key={filter.key} filter={filter} />
            ))}
          </div>
          <div className="flex gap-2">
            <Button type="button" size="tap" className="flex-1 font-bold" onClick={() => setOpen(false)}>
              {resultLabel ? `הצגת ${resultLabel}` : "הצגה"}
            </Button>
            <Button type="button" variant="ghost" size="tap" onClick={clear} disabled={on.length === 0}>
              ניקוי
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function InlineFilter({ filter }: { filter: ListFilter }) {
  const id = useId();
  if (filter.kind === "select") {
    return <FilterSelect filter={filter} className="h-10 max-w-52 rounded-xl border-forest/15 bg-card" />;
  }
  if (filter.kind === "toggle") return <FilterToggle filter={filter} className="h-10 px-1" />;
  return (
    <div className="flex items-center gap-1.5">
      <Label htmlFor={id} className="whitespace-nowrap text-sm font-medium text-muted-foreground">
        {filter.label}
      </Label>
      <Input
        id={id}
        type="date"
        value={filter.value}
        onChange={(e) => filter.onChange(e.target.value)}
        className="h-10 w-[8.25rem] rounded-xl border-forest/15 bg-card"
      />
    </div>
  );
}

function StackedFilter({ filter }: { filter: ListFilter }) {
  const id = useId();
  if (filter.kind === "toggle") return <FilterToggle filter={filter} className="h-11" />;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{filter.label}</Label>
      {filter.kind === "select" ? (
        <FilterSelect id={id} filter={filter} className="h-11 w-full rounded-xl" />
      ) : (
        <Input
          id={id}
          type="date"
          value={filter.value}
          onChange={(e) => filter.onChange(e.target.value)}
          className="h-11 rounded-xl"
        />
      )}
    </div>
  );
}

function FilterToggle({ filter, className }: { filter: ToggleFilter; className: string }) {
  return (
    <Label className={cn("cursor-pointer gap-2 text-sm font-medium", className)}>
      <Checkbox
        checked={filter.value}
        onCheckedChange={(checked) => filter.onChange(checked === true)}
        className="size-[18px] bg-card"
      />
      {filter.label}
    </Label>
  );
}

function FilterSelect({ id, filter, className }: { id?: string; filter: SelectFilter; className: string }) {
  return (
    <Select dir="rtl" value={filter.value} onValueChange={filter.onChange}>
      <SelectTrigger id={id} aria-label={filter.label} className={cn("shadow-none", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {filter.options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
