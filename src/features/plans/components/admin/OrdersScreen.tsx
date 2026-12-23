"use client";

import { useMemo, useState } from "react";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { ArrowRight } from "lucide-react";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { SimpleTablePagination } from "@/components/admin/TablePagination";
import { usePhonePanel } from "@/hooks/usePhonePanel";
import { BRANCH_FILTER_ALL } from "@/lib/admin/branch-filter";
import { cn } from "@/lib/utils";
import type { BranchOption } from "@/types/branches";
import type { MorningWebhookEvent } from "@/types/plans";
import type { AdminOrderRow } from "../../lib/actions/admin-orders";
import { filterOrders, ORDER_FILTER_LABELS, ORDER_FILTERS, searchOrders, type OrderFilter } from "../../lib/order-list";
import { EventRecord, OrderRecord } from "./OrderRecord";
import { orderRowId, OrdersList } from "./OrdersList";

const PAGE_SIZE = 20;

interface OrdersScreenProps {
  /** The newest orders, and every one flagged for a refund. */
  orders: AdminOrderRow[];
  /** Every sale below list price, also older ones. */
  discounted: AdminOrderRow[];
  /** Morning deliveries no order took; Admins only. */
  events: MorningWebhookEvent[];
  branches: BranchOption[];
  /** The Israel day. */
  today: string;
  /** How many orders the list goes back. */
  limit: number;
}

/** The orders: what waits for a person first, and the picked one beside the list (instead of it on a phone). */
export function OrdersScreen({ orders, discounted, events, branches, today, limit }: OrdersScreenProps) {
  const [branch, setBranch] = useQueryState("branch", { shallow: false });
  const [picked, setPicked] = useQueryState("show", parseAsStringLiteral(ORDER_FILTERS));
  const [asked, setAsked] = useQueryState("order", parseAsString);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const found = useMemo(() => searchOrders(orders, search), [orders, search]);
  const foundDiscounts = useMemo(() => searchOrders(discounted, search), [discounted, search]);
  // A delivery has no name and no branch to look for.
  const looseEvents = search.trim() === "" && branch === null ? events : [];
  const of = (key: OrderFilter) => filterOrders(found, foundDiscounts, key);
  const todo = of("todo").length + looseEvents.length;
  const filter: OrderFilter = picked ?? (todo > 0 ? "todo" : "all");

  const listed = of(filter);
  const listedEvents = filter === "todo" ? looseEvents : [];
  const total = listed.length + listedEvents.length;
  const shownPage = Math.min(page, Math.max(0, Math.ceil(total / PAGE_SIZE) - 1));
  const [from, to] = [shownPage * PAGE_SIZE, (shownPage + 1) * PAGE_SIZE];
  const onPage = listed.slice(from, to);
  const eventsOnPage = listedEvents.slice(Math.max(0, from - listed.length), Math.max(0, to - listed.length));

  // What was asked for stays open when a filter leaves it out, as once it is
  // handled; with none asked for, a computer shows the first of the page.
  const askedOrder = [...orders, ...discounted].find((order) => order.id === asked) ?? null;
  const askedEvent = events.find((event) => event.delivery_id === asked) ?? null;
  const isAsked = askedOrder !== null || askedEvent !== null;
  const order = askedOrder ?? (askedEvent ? null : (onPage[0] ?? null));
  const event = askedEvent ?? (order ? null : (eventsOnPage[0] ?? null));
  const shownId = order?.id ?? event?.delivery_id ?? null;
  const panel = usePhonePanel(isAsked ? shownId : null, orderRowId);
  const onPhoneList = cn(isAsked && "max-lg:hidden");
  const fromFirstPage = (apply: () => void) => {
    apply();
    setPage(0);
  };

  return (
    <div className="space-y-3 lg:space-y-5">
      <div className={onPhoneList}>
        <FilterBar
          search={search}
          onSearchChange={(value) => fromFirstPage(() => setSearch(value))}
          searchLabel="שם או טלפון"
          filters={
            branches.length > 1
              ? [
                  {
                    kind: "select",
                    key: "branch",
                    label: "סניף",
                    value: branch ?? BRANCH_FILTER_ALL,
                    all: BRANCH_FILTER_ALL,
                    options: [
                      { value: BRANCH_FILTER_ALL, label: "כל הסניפים" },
                      ...branches.map(({ id, nameHe }) => ({ value: id, label: nameHe })),
                    ],
                    onChange: (value) =>
                      fromFirstPage(() => void setBranch(value === BRANCH_FILTER_ALL ? null : value)),
                  },
                ]
              : []
          }
          resultLabel={`${total} הזמנות`}
          after={
            <p className="w-full text-[13px] text-muted-foreground lg:ms-auto lg:w-auto">
              {limit} ההזמנות האחרונות, מההרשמה באתר ומהצוות
            </p>
          }
        />
      </div>

      <div className="items-start gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className={cn("space-y-3 lg:space-y-0", LIST_CARD_ON_COMPUTER, onPhoneList)}>
          <div className="lg:p-3.5 lg:pb-1.5">
            <FilterChips
              label="אילו הזמנות"
              chips={ORDER_FILTERS.map((key) => ({
                key,
                label: ORDER_FILTER_LABELS[key],
                count: key === "todo" ? todo : of(key).length,
              }))}
              picked={filter}
              onPick={(key) => fromFirstPage(() => void setPicked(key))}
            />
          </div>
          <div className={cn(LIST_CARD_CLASS, "lg:rounded-none lg:border-0")}>
            <OrdersList
              orders={onPage}
              events={eventsOnPage}
              filter={filter}
              shownId={shownId}
              today={today}
              onOpen={(id) => void setAsked(id, { history: "push" })}
            />
            {total > PAGE_SIZE && (
              <div className="border-t border-forest/10 px-2">
                <SimpleTablePagination
                  totalItems={total}
                  pageSize={PAGE_SIZE}
                  currentPage={shownPage}
                  onPageChange={setPage}
                  itemLabel="הזמנות"
                />
              </div>
            )}
          </div>
        </div>

        {(order || event) && (
          <div ref={panel} className={cn("min-w-0 scroll-mt-20", !isAsked && "max-lg:hidden")}>
            <button
              type="button"
              onClick={() => void setAsked(null)}
              className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              חזרה לרשימה
            </button>
            {order ? <OrderRecord key={order.id} order={order} /> : event && <EventRecord event={event} />}
          </div>
        )}
      </div>
    </div>
  );
}

/** On a computer the filter pills sit inside the list's card; on a phone they stand above it. */
const LIST_CARD_ON_COMPUTER =
  "lg:overflow-hidden lg:rounded-2xl lg:border lg:border-forest/10 lg:bg-card";
