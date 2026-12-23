import type { ReactNode } from "react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { BuilderActionsApi } from "./useBuilderActions";

interface BuilderButtonsProps {
  /** A published Survey keeps its state on save, so it offers "return to draft" instead of "publish". */
  published: boolean;
  actions: Pick<BuilderActionsApi, "pending" | "save" | "publish" | "backToDraft">;
}

interface ActionButtonProps {
  primary?: boolean;
  disabled: boolean;
  spinning: boolean;
  icon?: ReactNode;
  onClick: () => void;
  children: string;
}

function ActionButton({ primary = false, disabled, spinning, icon, onClick, children }: ActionButtonProps) {
  return (
    <Button type="button" variant={primary ? "brand" : "outline"} size="tap" className="font-bold" disabled={disabled} onClick={onClick}>
      {spinning ? <Loader2 aria-hidden="true" className="animate-spin" /> : icon}
      {children}
    </Button>
  );
}

/** Save and publish a draft, or return a published Survey to draft and save it. */
export function BuilderButtons({ published, actions }: BuilderButtonsProps) {
  const { pending } = actions;
  const disabled = pending !== null;
  if (published) {
    return (
      <>
        <ActionButton disabled={disabled} spinning={pending === "unpublish"} onClick={actions.backToDraft}>
          החזרה לטיוטה
        </ActionButton>
        <ActionButton primary disabled={disabled} spinning={pending === "save"} onClick={actions.save}>
          שמירה
        </ActionButton>
      </>
    );
  }
  return (
    <>
      <ActionButton disabled={disabled} spinning={pending === "save"} onClick={actions.save}>
        שמירה כטיוטה
      </ActionButton>
      <ActionButton
        primary
        disabled={disabled}
        spinning={pending === "publish"}
        icon={<Send aria-hidden="true" />}
        onClick={actions.publish}
      >
        פרסום
      </ActionButton>
    </>
  );
}
