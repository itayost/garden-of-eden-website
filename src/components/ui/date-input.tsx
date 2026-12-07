"use client"

import * as React from "react"
import { CalendarDays } from "lucide-react"

import { cn } from "@/lib/utils"
import { fieldDate } from "@/lib/utils/iso-date"
import { INPUT_BOX_CLASS } from "@/components/ui/input-box"

const EMPTY_TEXT = "יום/חודש/שנה"

type DateInputProps = Omit<React.ComponentProps<"input">, "type">

/**
 * A date field that always reads DD/MM/YYYY. The browser's own date control
 * stays underneath, invisible and covering the box, so tapping or clicking
 * still opens the native picker, forms and refs still get a real
 * <input type="date"> with its YYYY-MM-DD value, and only the text the person
 * sees is drawn here.
 */
export function DateInput({ className, ref, value, defaultValue, onChange, onClick, ...props }: DateInputProps) {
  const inner = React.useRef<HTMLInputElement | null>(null)
  const [uncontrolled, setUncontrolled] = React.useState(() => String(defaultValue ?? ""))
  const controlled = value !== undefined
  const current = controlled ? String(value ?? "") : uncontrolled

  // A form library can set an uncontrolled field's value straight on the
  // element (react-hook-form's reset re-registers the field through its ref),
  // with no change event; pick that up after every render. It sets state only
  // when the element and the text differ, so it settles after one pass.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  React.useLayoutEffect(() => {
    const el = inner.current
    if (!controlled && el && el.value !== uncontrolled) setUncontrolled(el.value)
  })

  const setRefs = React.useCallback(
    (el: HTMLInputElement | null) => {
      inner.current = el
      if (typeof ref === "function") ref(el)
      else if (ref) ref.current = el
    },
    [ref]
  )

  const text = fieldDate(current)

  return (
    <span
      data-slot="date-input"
      className={cn(
        INPUT_BOX_CLASS,
        "relative inline-flex items-center gap-2",
        "has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-ring has-[input:focus-visible]:ring-[3px]",
        "has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-destructive/20 dark:has-[input[aria-invalid=true]]:ring-destructive/40",
        "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50",
        className
      )}
    >
      <span aria-hidden className={cn("flex-1 whitespace-nowrap tabular-nums", !text && "text-muted-foreground")}>
        {text ?? EMPTY_TEXT}
      </span>
      <CalendarDays aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <input
        {...props}
        ref={setRefs}
        type="date"
        data-slot="input"
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          if (!controlled) setUncontrolled(event.target.value)
          onChange?.(event)
        }}
        onClick={(event) => {
          onClick?.(event)
          const el = event.currentTarget
          if (event.defaultPrevented || el.disabled || el.readOnly) return
          try {
            el.showPicker()
          } catch {
            // Older browsers, or a click that does not count as the person's own:
            // the native control still opens its picker its own way.
          }
        }}
        className="absolute inset-0 size-full cursor-pointer text-base opacity-0 disabled:cursor-not-allowed"
      />
    </span>
  )
}
