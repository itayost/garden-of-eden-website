import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { shortDateYear } from "@/lib/utils/iso-date";
import { cn } from "@/lib/utils";
import type { FormView } from "../lib/form-view";
import { PanelHeader } from "./PanelHeader";

/** One trainee's form: whose it is, what may need care, and every answer. */
export function FormPanel({ view, actions }: { view: FormView; actions?: React.ReactNode }) {
  const about = [
    view.age !== null && `גיל ${view.age}`,
    view.submittedAt &&
      `נשלח ב-${shortDateYear(israelDateStr(view.submittedAt))} בשעה ${israelClock(view.submittedAt)}`,
  ].filter(Boolean);
  return (
    <article className="space-y-5">
      <PanelHeader
        title={
          <Link
            href={`/admin/users/${view.userId}`}
            className="underline decoration-forest/25 underline-offset-[6px] hover:decoration-forest"
          >
            {view.name}
          </Link>
        }
        subtitle={about.join(" · ")}
        actions={actions}
      />

      {view.alerts.map((alert) => (
        <div
          key={alert.title}
          className="flex gap-3 rounded-2xl border border-attention-border bg-attention px-4 py-3 text-[15px]"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-attention-ink" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-bold text-attention-ink">{alert.title}</p>
            <p className="whitespace-pre-line break-words">{alert.text}</p>
          </div>
        </div>
      ))}

      {view.sections.map((section) => (
        <section key={section.title} className="border-t border-forest/10 pt-5 first-of-type:border-0 first-of-type:pt-0">
          <h3 className="mb-3 text-[15px] font-bold">{section.title}</h3>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {section.fields.map((field) => (
              <div key={field.label} className={cn("min-w-0", field.wide && "sm:col-span-2")}>
                <dt className="text-[13.5px] text-muted-foreground">{field.label}</dt>
                <dd className="whitespace-pre-line break-words text-[15px] font-semibold">
                  {field.value ?? <span className="font-normal text-muted-foreground">לא מולא</span>}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </article>
  );
}
