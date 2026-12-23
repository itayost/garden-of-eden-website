"use client";

import type { Control, FieldValues, Path } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PickButtons } from "@/components/forms/PickButtons";
import type { BranchTerms } from "../../../../content/terms";
import {
  HEALTH_DECLARATION,
  PAYMENT_DECLARATION,
  PHOTO_ANSWERS,
  PHOTO_NOTICE,
  TERMS_DECLARATION,
} from "../lib/declarations";
import { TermsSheet } from "./TermsSheet";
import { CardTitle, JoinCard } from "./ui/JoinCard";

/** The four fields every agreement form shares. */
export interface DeclarationValues extends FieldValues {
  declaresHealthy: boolean;
  acceptsTerms: boolean;
  authorizesPayment: boolean;
  photoConsent?: "yes" | "no";
}

const TEXT_CLASS = "inline text-pretty text-[15px] font-normal leading-normal";
const MESSAGE_CLASS = "text-[13.5px] font-semibold";

const PHOTO_OPTIONS = (["yes", "no"] as const).map((value) => ({ value, label: PHOTO_ANSWERS[value] }));

function DeclarationField<T extends DeclarationValues>({
  control,
  name,
  disabled,
  children,
}: {
  control: Control<T>;
  name: "declaresHealthy" | "acceptsTerms" | "authorizesPayment";
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <FormField
      control={control}
      name={name as Path<T>}
      render={({ field }) => (
        <FormItem className="flex items-start gap-3 border-b border-forest/12 py-3.5">
          <FormControl>
            <Checkbox
              ref={field.ref}
              className="size-6 scroll-my-24 rounded-md shadow-none"
              checked={field.value === true}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              disabled={disabled}
            />
          </FormControl>
          <div className="min-w-0 flex-1 space-y-1">
            <FormLabel required className={`${TEXT_CLASS} cursor-pointer data-[error=true]:text-forest`}>
              {children}{" "}
            </FormLabel>
            <FormMessage className={MESSAGE_CLASS} />
          </div>
        </FormItem>
      )}
    />
  );
}

/**
 * The declarations block of the הסכם התקשרות: health, terms and cancellation
 * policy, payment authorization, photo consent. Shared by the online
 * enrollment form and the later signing page so the wording is one
 * (lib/declarations.ts, which the signed copy reads too).
 */
export function AgreementDeclarations<T extends DeclarationValues>({
  control,
  disabled,
  showPayment = true,
  terms,
}: {
  control: Control<T>;
  disabled?: boolean;
  /** The תקנון the parent accepts: the branch the Plan is sold at, with its catalog's validity. */
  terms: BranchTerms;
  /** False for a Plan given without charging: there is nothing to authorize. */
  showPayment?: boolean;
}) {
  return (
    <JoinCard className="gap-0">
      <CardTitle>הצהרות ואישורים</CardTitle>
      <DeclarationField control={control} name="declaresHealthy" disabled={disabled}>
        {HEALTH_DECLARATION}
      </DeclarationField>
      <DeclarationField control={control} name="acceptsTerms" disabled={disabled}>
        {TERMS_DECLARATION.before} <TermsSheet terms={terms} label={TERMS_DECLARATION.terms} /> {TERMS_DECLARATION.and}{" "}
        <a
          href="/cancellation-policy"
          target="_blank"
          rel="noreferrer"
          className="font-semibold underline underline-offset-[3px]"
        >
          {TERMS_DECLARATION.cancellation}
        </a>{" "}
        {TERMS_DECLARATION.after}
      </DeclarationField>
      {showPayment && (
        <DeclarationField control={control} name="authorizesPayment" disabled={disabled}>
          {PAYMENT_DECLARATION}
        </DeclarationField>
      )}

      <FormField
        control={control}
        name={"photoConsent" as Path<T>}
        render={({ field, fieldState }) => (
          <FormItem className="gap-3 pt-3.5">
            <FormLabel required className={`${TEXT_CLASS} data-[error=true]:text-forest`}>
              {PHOTO_NOTICE}{" "}
            </FormLabel>
            <PickButtons
              options={PHOTO_OPTIONS}
              value={field.value}
              onChange={field.onChange}
              label="צילום במהלך האימונים"
              idPrefix="photo"
              disabled={disabled}
              invalid={fieldState.invalid}
              firstRef={field.ref}
            />
            <FormMessage className={MESSAGE_CLASS} />
          </FormItem>
        )}
      />
    </JoinCard>
  );
}
