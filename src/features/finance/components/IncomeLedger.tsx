"use client";

import { useState } from "react";
import { TabStrip } from "@/components/admin/lists/TabStrip";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import type { IncomeReport } from "../lib/income";
import { ArboxList } from "./ArboxList";
import { PaymentsTable } from "./PaymentsTable";
import { RefundsList } from "./RefundsList";

const PANEL_CLASS =
  "mt-0 max-lg:overflow-hidden max-lg:rounded-2xl max-lg:border max-lg:border-forest/10 max-lg:bg-card";

type LedgerReport = Pick<IncomeReport, "from" | "to" | "payments" | "refundRows" | "arbox">;

/** The rows behind the numbers: payments, refunds, and what was sold in Arbox. */
export function IncomeLedger({ report }: { report: LedgerReport }) {
  const [tab, setTab] = useState("payments");
  const multiDay = report.from !== report.to;
  return (
    <section
      aria-label="פירוט"
      className="min-w-0 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-forest/10 lg:bg-card"
    >
      <Tabs value={tab} onValueChange={setTab} dir="rtl" className="gap-3">
        <div className="lg:px-4 lg:pt-4">
          <TabStrip
            label="פירוט ההכנסות"
            active={tab}
            tabs={[
              { key: "payments", label: "תשלומים", count: report.payments.length },
              { key: "refunds", label: "החזרים", count: report.refundRows.length },
              { key: "arbox", label: "Arbox", count: report.arbox.entries.length },
            ]}
          />
        </div>
        <TabsContent value="payments" className={PANEL_CLASS}>
          <PaymentsTable payments={report.payments} multiDay={multiDay} />
        </TabsContent>
        <TabsContent value="refunds" className={PANEL_CLASS}>
          <RefundsList refunds={report.refundRows} multiDay={multiDay} />
        </TabsContent>
        <TabsContent value="arbox" className={PANEL_CLASS}>
          <ArboxList entries={report.arbox.entries} />
        </TabsContent>
      </Tabs>
    </section>
  );
}
