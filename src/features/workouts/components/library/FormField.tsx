import { Label } from "@/components/ui/label";

/** A field's box in the exercise form. */
export const FIELD_CLASS = "h-11 rounded-xl";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}

/** A labelled field, with what is wrong under it. */
export function FormField({ id, label, error, children }: FormFieldProps) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
