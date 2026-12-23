import type { ReactNode } from "react";
import { Check } from "lucide-react";
import type { EnrollmentAgreement } from "@/types/plans";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { ddmmyyyy } from "@/lib/plans/confirmation-copy";
import { formatIls } from "@/lib/utils/money";
import { signedDeclarations } from "../lib/declarations";

/** Signing times are Israel times, whatever clock the server runs on; en-GB writes DD/MM/YYYY like every other date here. */
const signedTime = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", ...options }).format(new Date(iso));

const DAY: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" };

function Field({ label, value, wide }: { label: string; value: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2 min-w-0" : "min-w-0"}>
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="min-h-5 break-words text-[15px] font-semibold">{value}</dd>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-t border-forest/12 pt-3.5 break-inside-avoid">
      <h3 className="text-[15.5px] font-bold">{title}</h3>
      <dl className="grid grid-cols-2 gap-x-3.5 gap-y-2.5">{children}</dl>
    </section>
  );
}

/** The link travels over WhatsApp; the full number stays in the database. */
const maskIdNumber = (id: string) =>
  id.length > 3 ? `${"*".repeat(id.length - 3)}${id.slice(-3)}` : id;

/** The signed agreement as the parent keeps it: short enough to print on a page. */
export function AgreementPrintable({ agreement, branchName }: { agreement: EnrollmentAgreement; branchName: string | null }) {
  const signedAt = agreement.signed_at;
  return (
    <article className="space-y-3.5 rounded-2xl border border-forest/12 bg-white p-[18px] lg:p-6 print:border-0 print:p-0">
      <header>
        <h2 className="text-[19px] font-bold leading-snug">הסכם התקשרות והרשמה</h2>
        <p className="text-[13.5px] text-muted-foreground">Garden Of Eden{branchName && `, סניף ${branchName}`}</p>
      </header>

      <Block title="פרטי ההורה / האפוטרופוס">
        <Field label="שם מלא" value={agreement.parent_name} />
        <Field label="מספר ת.ז" value={<bdi dir="ltr">{maskIdNumber(agreement.parent_id_number)}</bdi>} />
        <Field label="טלפון נייד" value={formatPhoneToLocal(agreement.parent_phone)} />
        <Field label='דוא"ל' value={agreement.parent_email} />
      </Block>

      <Block title="פרטי החניך/ה">
        <Field label="שם מלא" value={agreement.child_name} />
        <Field label="תאריך לידה" value={agreement.child_birthdate ? ddmmyyyy(agreement.child_birthdate) : null} />
        <Field label="אלרגיות / מגבלות רפואיות ידועות" value={agreement.medical_notes} wide />
      </Block>

      <Block title="פרטי המסלול הנרכש">
        <Field label="סוג מסלול" value={agreement.plan_name} />
        <Field label="תאריך תחילה" value={ddmmyyyy(agreement.plan_start_on)} />
        <Field label="עלות" value={formatIls(Number(agreement.plan_price_ils))} />
        <Field label="אמצעי תשלום" value={agreement.payment_method} />
      </Block>

      <Block title="איש קשר נוסף למקרה חירום">
        <Field label="שם מלא" value={agreement.emergency_contact_name} />
        <Field label="טלפון" value={formatPhoneToLocal(agreement.emergency_contact_phone)} />
      </Block>

      <section className="space-y-2 border-t border-forest/12 pt-3.5">
        <h3 className="text-[15.5px] font-bold">הצהרות ואישורים</h3>
        <ul className="space-y-2 text-[14.5px] leading-normal">
          {signedDeclarations(agreement).map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Check className="mt-0.5 size-[18px] shrink-0" strokeWidth={2.6} aria-hidden />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>

      <Block title="חתימה">
        <Field label="שם ההורה + חתימה" value={agreement.signature_name} />
        <Field label="תאריך" value={signedAt && signedTime(signedAt, DAY)} />
      </Block>
      {signedAt && (
        <p className="text-[13px] text-muted-foreground">
          נחתם דיגיטלית בתאריך {signedTime(signedAt, { ...DAY, hour: "2-digit", minute: "2-digit" })}.
        </p>
      )}
    </article>
  );
}
