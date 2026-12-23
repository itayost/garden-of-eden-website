"use client";

import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { findSimilarCategory, normalizeCategoryName } from "@/features/workouts/lib/grid-utils";
import type { ExerciseInput } from "@/lib/validations/workout-exercise";
import { FIELD_CLASS, FormField } from "./FormField";

/** Turns the list into a text field instead of picking a value. */
const NEW_CATEGORY = "__new__";

interface CategoryFieldProps {
  categories: readonly string[];
  /** The edited exercise's own category, which belongs in the list even when it is the only one using it. */
  own: string | null;
}

export function CategoryField({ categories, own }: CategoryFieldProps) {
  const { control, setValue, formState } = useFormContext<ExerciseInput>();
  const value = useWatch({ control, name: "main_category" });
  const [typing, setTyping] = useState(false);
  const options = own && !categories.includes(own) ? [...categories, own] : categories;
  // A new name that differs only by spacing, dash shape or case would split
  // one category in two that look the same in every filter.
  const similar = typing ? findSimilarCategory(value, options) : null;

  const set = (name: string) => setValue("main_category", name, { shouldDirty: true, shouldValidate: name !== "" });
  const pick = (name: string) => {
    set(name === NEW_CATEGORY ? "" : name);
    setTyping(name === NEW_CATEGORY);
  };

  return (
    <FormField id="ex-category" label="קטגוריה" error={formState.errors.main_category?.message}>
      {typing ? (
        <>
          <Input
            id="ex-category"
            autoFocus
            placeholder="שם הקטגוריה החדשה"
            className={FIELD_CLASS}
            value={value}
            onChange={(event) => set(event.target.value)}
          />
          {similar && (
            <p className="text-[13px] text-muted-foreground">
              יש כבר קטגוריה דומה:{" "}
              <button type="button" className="font-bold underline" onClick={() => pick(similar)}>
                {similar}
              </button>
            </p>
          )}
          <button
            type="button"
            className="text-[13px] text-muted-foreground underline"
            onClick={() => pick(normalizeCategoryName(own))}
          >
            בחירה מהרשימה
          </button>
        </>
      ) : (
        <Select dir="rtl" value={value} onValueChange={(name) => name && pick(name)}>
          <SelectTrigger id="ex-category" className={`w-full data-[size=default]:h-11 ${FIELD_CLASS}`}>
            <SelectValue placeholder="בחירת קטגוריה" />
          </SelectTrigger>
          <SelectContent>
            {options.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
            <SelectItem value={NEW_CATEGORY}>קטגוריה חדשה...</SelectItem>
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
