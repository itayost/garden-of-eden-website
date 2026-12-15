import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { STATE_LABELS, type ConversationState } from "../lib/inbox-rules";

const TONES: Record<ConversationState, string> = {
  waiting: "border-transparent bg-amber-500 text-white",
  staff: "border-transparent bg-sky-600 text-white",
  bot: "border-transparent bg-grass text-white",
  sent: "",
  quiet: "",
};

export function StateBadge({ state }: { state: ConversationState }) {
  return (
    <Badge variant={state === "quiet" || state === "sent" ? "outline" : "default"} className={cn(TONES[state])}>
      {STATE_LABELS[state]}
    </Badge>
  );
}
