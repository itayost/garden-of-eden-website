"use client";

import { useState, useEffect, useCallback, useId, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, PlayCircle, StopCircle, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  clockInAction,
  clockOutAction,
  checkAndAutoEndShiftAction,
} from "@/lib/actions/trainer-shifts";
import { isSaturdayInIsrael } from "@/lib/utils/israel-time";
import type { ShiftPeriod } from "@/lib/constants/shifts";
import {
  enqueueShiftAction,
  getAllQueuedActions,
  sendBeaconSync,
  repopulateFromIDB,
  clearProcessedFromLocalStorage,
} from "@/lib/offline/shift-queue";
import { useConnectionStatus } from "@/hooks/use-connection-status";
import { useShiftQueueSync } from "@/hooks/use-shift-queue-sync";
import { ConnectionBanner } from "./ConnectionBanner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { BranchOption } from "@/types/branches";

interface ShiftStatusCardProps {
  // shift_period is absent on optimistic pending shifts: the period is
  // inferred server-side, so it only appears once the insert round-trips.
  initialShift: {
    id: string;
    start_time: string;
    shift_period?: ShiftPeriod;
  } | null;
  /** Active branches the trainer belongs to. More than one means they must pick. */
  branchOptions: BranchOption[];
  /** The branch list failed to load: no picker, so the server picks (as for an offline replay). */
  branchesUnknown?: boolean;
  /** The open shift could not be read, so "not on shift" may not be true. */
  statusUnknown?: boolean;
}

const CHOOSE_BRANCH = "בחרו באיזה סניף המשמרת";

function formatElapsed(startTime: string): string {
  const start = new Date(startTime);
  const now = new Date();
  const diffMs = now.getTime() - start.getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getHoursElapsed(startTime: string): number {
  const start = new Date(startTime);
  return (Date.now() - start.getTime()) / (1000 * 60 * 60);
}

export function ShiftStatusCard({
  initialShift,
  branchOptions,
  branchesUnknown = false,
  statusUnknown = false,
}: ShiftStatusCardProps) {
  const [activeShift, setActiveShift] = useState(initialShift);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(
    initialShift ? formatElapsed(initialShift.start_time) : ""
  );
  const [isSaturday, setIsSaturday] = useState(false);
  const [pendingClockOut, setPendingClockOut] = useState(false);
  // A dual-branch trainer must say where they are; one branch needs no choice.
  const [branchId, setBranchId] = useState<string | null>(
    branchOptions.length === 1 ? branchOptions[0].id : null,
  );
  const needsBranchChoice = branchOptions.length > 1;
  // Errors stay on the card next to the button, not only in a toast that fades.
  const [branchError, setBranchError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const branchTriggerRef = useRef<HTMLButtonElement>(null);
  const branchErrorId = useId();
  const actionErrorId = useId();
  const router = useRouter();

  // Connection & queue sync
  const { isOnline, isReachable } = useConnectionStatus();
  const { pendingCount, isSyncing, syncQueue } = useShiftQueueSync();
  const isConnected = isOnline && isReachable;

  // Reconcile optimistic state: when queue drains, fetch real state from server
  useEffect(() => {
    const handler = () => {
      const isPendingState =
        activeShift?.id.startsWith("pending-") || pendingClockOut;
      if (isPendingState && getAllQueuedActions().length === 0) {
        setPendingClockOut(false);
        router.refresh();
      }
    };
    window.addEventListener("shift-queue-changed", handler);
    return () => window.removeEventListener("shift-queue-changed", handler);
  }, [activeShift, pendingClockOut, router]);

  // Listen for SW background sync messages
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "shift-queue-synced") {
        // Remove SW-processed items from localStorage to stay in sync
        if (event.data.processedIds?.length > 0) {
          clearProcessedFromLocalStorage(event.data.processedIds);
        }
        setPendingClockOut(false);
        router.refresh();
      } else if (event.data?.type === "shift-queue-auth-needed") {
        toast.error("נדרשת התחברות מחדש לסנכרון משמרות");
      }
    };
    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", handleMessage);
    };
  }, [router]);

  // Check Saturday status on mount and every minute
  useEffect(() => {
    const check = () => setIsSaturday(isSaturdayInIsrael());
    check();
    const interval = setInterval(check, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // sendBeacon on page hide / repopulate from IDB on page show
  useEffect(() => {
    const handlePageHide = () => sendBeaconSync();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        // Last-resort sync for "tap and put phone away"
        sendBeaconSync();
      } else {
        // Page became visible — recover any items that sendBeacon cleared from
        // localStorage but the SW hasn't processed yet (still in IDB).
        repopulateFromIDB();
      }
    };
    // pagehide is more reliable than beforeunload on mobile
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Sync local state when server data changes (after router.refresh)
  useEffect(() => {
    setActiveShift(initialShift);
  }, [initialShift]);

  // Update elapsed timer every second
  useEffect(() => {
    if (!activeShift) return;

    const interval = setInterval(() => {
      setElapsed(formatElapsed(activeShift.start_time));
    }, 1000);

    return () => clearInterval(interval);
  }, [activeShift]);

  // Check for auto-end every 5 minutes (only when connected)
  useEffect(() => {
    if (!activeShift || !isConnected) return;

    const checkInterval = setInterval(async () => {
      try {
        const result = await checkAndAutoEndShiftAction();
        if (result.autoEnded) {
          toast.warning("המשמרת הסתיימה אוטומטית אחרי 12 שעות");
          setActiveShift(null);
          router.refresh();
        }
      } catch {
        // Silently ignore — we're polling, will retry next interval
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(checkInterval);
  }, [activeShift, isConnected, router]);

  const handleClockIn = useCallback(async () => {
    setActionError(null);
    if (needsBranchChoice && !branchId) {
      setBranchError(CHOOSE_BRANCH);
      branchTriggerRef.current?.focus();
      return;
    }
    setBranchError(null);
    setLoading(true);
    const clientTimestamp = new Date().toISOString();

    if (!isConnected) {
      // Queue for later sync
      enqueueShiftAction("clock_in", clientTimestamp, branchId);
      // Optimistic UI — show as active with the timestamp
      setActiveShift({ id: `pending-${Date.now()}`, start_time: clientTimestamp });
      toast.info("המשמרת תסונכרן כשהחיבור יחזור");
      setLoading(false);
      return;
    }

    try {
      const result = await clockInAction(clientTimestamp, branchId, branchesUnknown);
      if (result.error) {
        // A branch problem belongs under the branch picker when there is one.
        if (needsBranchChoice && result.error === CHOOSE_BRANCH) setBranchError(result.error);
        else setActionError(result.error);
      } else {
        toast.success("משמרת התחילה!");
        router.refresh();
      }
    } catch {
      // Network failed mid-request — queue it
      enqueueShiftAction("clock_in", clientTimestamp, branchId);
      setActiveShift({ id: `pending-${Date.now()}`, start_time: clientTimestamp });
      toast.info("אין חיבור - המשמרת תסונכרן כשהחיבור יחזור");
    }

    setLoading(false);
  }, [isConnected, router, branchId, needsBranchChoice, branchesUnknown]);

  const handleClockOut = useCallback(async () => {
    setActionError(null);
    setLoading(true);
    const clientTimestamp = new Date().toISOString();

    if (!isConnected) {
      enqueueShiftAction("clock_out", clientTimestamp);
      setPendingClockOut(true);
      toast.info("סיום המשמרת יסונכרן כשהחיבור יחזור");
      setLoading(false);
      return;
    }

    try {
      const result = await clockOutAction(clientTimestamp);
      if (result.error) {
        setActionError(result.error);
      } else {
        toast.success("משמרת הסתיימה!");
        setActiveShift(null);
        setPendingClockOut(false);
        router.refresh();
      }
    } catch {
      // Network failed mid-request — queue it
      enqueueShiftAction("clock_out", clientTimestamp);
      setPendingClockOut(true);
      toast.info("אין חיבור - סיום המשמרת יסונכרן כשהחיבור יחזור");
    }

    setLoading(false);
  }, [isConnected, router]);

  const hoursElapsed = activeShift ? getHoursElapsed(activeShift.start_time) : 0;
  const isNear12Hours = hoursElapsed >= 11;
  const isPendingClockIn = activeShift?.id.startsWith("pending-");
  const isPending = isPendingClockIn || pendingClockOut;

  return (
    <div>
      <ConnectionBanner
        isOnline={isOnline}
        isReachable={isReachable}
        pendingCount={pendingCount}
        isSyncing={isSyncing}
        onRetry={syncQueue}
      />
      <Card>
        <CardContent>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-chip text-forest">
                <Clock className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">סטטוס משמרת</h3>
                {activeShift ? (
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="default" className={isPending ? "bg-attention-chip text-attention-ink" : "bg-done text-done-ink"}>
                      {pendingClockOut
                        ? "ממתין לסנכרון סיום"
                        : isPendingClockIn
                          ? "ממתין לסנכרון"
                          : "במשמרת"}
                    </Badge>
                    {activeShift.shift_period === "morning" && (
                      <Badge variant="outline" className="text-attention-ink">
                        בוקר
                      </Badge>
                    )}
                    {isNear12Hours && (
                      <Badge variant="destructive" className="gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        קרוב ל-12 שעות
                      </Badge>
                    )}
                  </div>
                ) : statusUnknown ? (
                  <p className="text-sm text-attention-ink">
                    לא הצלחנו לבדוק אם יש לך משמרת פתוחה
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">לא במשמרת</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              {activeShift && (
                <div className="text-end">
                  <p className="font-display text-4xl leading-none tabular-nums">
                    {elapsed}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    התחלה:{" "}
                    {new Date(activeShift.start_time).toLocaleTimeString("he-IL", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })}
                  </p>
                </div>
              )}

              {activeShift ? (
                <Button
                  onClick={handleClockOut}
                  disabled={loading || isSyncing || pendingClockOut}
                  variant="destructive"
                  size="lg"
                  className="min-w-[140px]"
                  aria-describedby={actionError ? actionErrorId : undefined}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 me-2 animate-spin" />
                  ) : (
                    <StopCircle className="h-4 w-4 me-2" />
                  )}
                  סיים משמרת
                </Button>
              ) : isSaturday ? (
                <div className="text-center">
                  <Button disabled size="lg" className="min-w-[140px]" variant="secondary">
                    <PlayCircle className="h-4 w-4 me-2" />
                    התחל משמרת
                  </Button>
                  <p className="text-sm text-muted-foreground mt-2">
                    לא ניתן להתחיל משמרת בשבת
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-stretch gap-2">
                  {needsBranchChoice && (
                    <Select
                      value={branchId ?? ""}
                      onValueChange={(value) => {
                        setBranchId(value);
                        setBranchError(null);
                      }}
                    >
                      <SelectTrigger
                        ref={branchTriggerRef}
                        className="min-w-[140px]"
                        aria-label="סניף המשמרת"
                        aria-invalid={branchError ? true : undefined}
                        aria-describedby={branchError ? branchErrorId : undefined}
                      >
                        <SelectValue placeholder="באיזה סניף?" />
                      </SelectTrigger>
                      <SelectContent>
                        {branchOptions.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.nameHe}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {branchError && (
                    <p id={branchErrorId} role="alert" className="text-sm font-medium text-destructive">
                      {branchError}
                    </p>
                  )}
                  <Button
                    onClick={handleClockIn}
                    disabled={loading || isSyncing}
                    variant="brand"
                    size="lg"
                    className="min-w-[140px]"
                    aria-describedby={actionError ? actionErrorId : undefined}
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 me-2 animate-spin" />
                    ) : (
                      <PlayCircle className="h-4 w-4 me-2" />
                    )}
                    התחל משמרת
                  </Button>
                </div>
              )}
            </div>
          </div>
          {actionError && (
            <p
              id={actionErrorId}
              role="alert"
              className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
            >
              {actionError}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
