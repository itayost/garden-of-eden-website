import * as React from "react"

import { cn } from "@/lib/utils"
import { DateInput } from "@/components/ui/date-input"
import { INPUT_BOX_CLASS } from "@/components/ui/input-box"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  // The browser draws a date control in its own language (MM/DD/YYYY in an
  // English browser), whatever the page's lang, so dates get their own field.
  if (type === "date") return <DateInput className={className} {...props} />

  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        INPUT_BOX_CLASS,
        "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:border-ring focus-visible:ring-ring focus-visible:ring-[3px]",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
