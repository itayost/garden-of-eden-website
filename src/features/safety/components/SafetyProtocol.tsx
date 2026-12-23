import { Phone } from "lucide-react";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { formatPhoneToLocal } from "@/lib/validations/common";
import type { Branch } from "@/types/branches";
import { EMERGENCY_NUMBERS, MEDICAL_EMERGENCY, SAFETY_SECTIONS } from "../../../../content/safety-protocol";
import { ProtocolSection } from "./ProtocolSection";
import { ProtocolSteps } from "./ProtocolSteps";

const CARD_CLASS = "rounded-2xl border border-forest/10 bg-card p-4 lg:p-5";

function EmergencyNumbers() {
  return (
    <section aria-label="מספרי חירום" className="grid grid-cols-3 gap-2 lg:gap-3">
      {EMERGENCY_NUMBERS.map((entry) => (
        <a
          key={entry.number}
          href={`tel:${entry.number}`}
          className="flex min-h-[72px] flex-col items-center justify-center gap-x-3 rounded-2xl border border-forest/10 bg-card px-3 py-2 outline-none transition-colors hover:bg-chip focus-visible:ring-2 focus-visible:ring-ring lg:flex-row"
        >
          <Phone aria-hidden="true" className="size-5 max-lg:hidden" />
          <strong className="text-2xl font-extrabold tabular-nums">{entry.number}</strong>
          <span className="text-[15px]">{entry.label}</span>
        </a>
      ))}
    </section>
  );
}

function BranchManagers({ branches }: { branches: readonly Branch[] }) {
  const managers = branches.filter((branch) => branch.manager_phone);
  return (
    <section aria-labelledby="managers-title" className={CARD_CLASS}>
      <h2 id="managers-title" className="text-[17px] font-bold">
        מנהלי הסניפים
      </h2>
      {managers.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          עדיין לא הוגדר טלפון למנהל סניף. ניתן להוסיף בעמוד הסניפים.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-forest/10">
          {managers.map((branch) => (
            <li key={branch.id} className="flex min-h-12 items-center justify-between gap-3">
              <span className="font-semibold">{branch.name_he}</span>
              <a
                href={`tel:${branch.manager_phone}`}
                dir="ltr"
                className={cn(CARD_LINK_CLASS, "tabular-nums")}
                aria-label={`חיוג למנהל סניף ${branch.name_he}`}
              >
                {formatPhoneToLocal(branch.manager_phone!)}
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Contents() {
  return (
    <nav aria-labelledby="contents-title" className={cn(CARD_CLASS, "max-lg:hidden print:hidden")}>
      <h2 id="contents-title" className="text-[17px] font-bold">
        בנוהל
      </h2>
      <ul className="mt-2 divide-y divide-forest/10">
        {[MEDICAL_EMERGENCY, ...SAFETY_SECTIONS].map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="flex min-h-11 items-center rounded-md outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {section.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The staff protocol as a readable page. On the field it is opened under
 * stress: the numbers to dial come first, then what to do in a medical
 * emergency, and the rest of the protocol after them.
 */
export function SafetyProtocol({ branches }: { branches: readonly Branch[] }) {
  return (
    <div className="space-y-4 lg:space-y-5">
      <EmergencyNumbers />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_1fr] lg:gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <section
          id={MEDICAL_EMERGENCY.id}
          aria-labelledby={`${MEDICAL_EMERGENCY.id}-title`}
          className="scroll-mt-20 break-inside-avoid rounded-2xl border border-forest/10 bg-card p-5 lg:p-6"
        >
          <h2 id={`${MEDICAL_EMERGENCY.id}-title`} className="text-xl font-extrabold leading-snug lg:text-[22px]">
            {MEDICAL_EMERGENCY.title}
          </h2>
          <p className="mt-0.5 text-[15px] text-muted-foreground">{MEDICAL_EMERGENCY.subtitle}</p>
          <ProtocolSteps items={MEDICAL_EMERGENCY.items} large />
        </section>
        <div className="flex flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:gap-5">
          <BranchManagers branches={branches} />
          <Contents />
        </div>
        <div className="grid max-lg:divide-y max-lg:divide-forest/10 max-lg:overflow-hidden max-lg:rounded-2xl max-lg:border max-lg:border-forest/10 lg:gap-5 xl:grid-cols-2">
          {SAFETY_SECTIONS.map((section) => (
            <ProtocolSection key={section.id} section={section} />
          ))}
        </div>
      </div>
      <p className="text-sm text-muted-foreground print:hidden">
        מגבלות רפואיות ואנשי קשר לחירום של כל מתאמן מופיעים בלוח היומי ובעמוד המתאמן.
      </p>
    </div>
  );
}
