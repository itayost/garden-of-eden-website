"use client";

import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Search } from "lucide-react";

export interface TraineeOption {
  id: string;
  full_name: string | null;
}

interface TraineeMultiSelectProps {
  trainees: TraineeOption[];
  selected: string[];
  onChange: (ids: string[]) => void;
}

/** The searchable list behind "מתאמן אחר"; the caller shows who is picked. */
export function TraineeMultiSelect({
  trainees,
  selected,
  onChange,
}: TraineeMultiSelectProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search) return trainees;
    const lower = search.toLowerCase();
    return trainees.filter((t) =>
      t.full_name?.toLowerCase().includes(lower)
    );
  }, [trainees, search]);

  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div className="space-y-2">
      {/* Search */}
      <div className="relative">
        <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="חיפוש מתאמנים..."
          className="pe-9"
        />
      </div>

      {/* Checkbox list */}
      <div className="max-h-60 space-y-1 overflow-y-auto rounded-2xl border border-forest/10 bg-card p-2">
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-2">
            לא נמצאו מתאמנים
          </p>
        ) : (
          filtered.map((trainee) => (
            <label
              key={trainee.id}
              className="flex min-h-11 items-center gap-2 px-2 py-1.5 rounded hover:bg-muted cursor-pointer text-sm"
            >
              <Checkbox
                checked={selected.includes(trainee.id)}
                onCheckedChange={() => toggle(trainee.id)}
              />
              {trainee.full_name || "ללא שם"}
            </label>
          ))
        )}
      </div>
    </div>
  );
}
