interface VerbalPanelProps {
  verbalTextHe: string | null;
  verbalTipHe: string | null;
}

export function VerbalPanel({ verbalTextHe, verbalTipHe }: VerbalPanelProps) {
  if (!verbalTextHe && !verbalTipHe) {
    return (
      <p className="text-sm text-muted-foreground py-4 text-center">
        אין תוכן בעל-פה לפרמטר זה
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {verbalTextHe && (
        <p className="text-sm text-muted-foreground leading-relaxed font-light border-s-2 border-s-forest/30 ps-3">
          {verbalTextHe}
        </p>
      )}
      {verbalTipHe && (
        <div className="rounded-xl bg-chip px-4 py-3">
          <p className="text-xs text-forest leading-relaxed">
            {verbalTipHe}
          </p>
        </div>
      )}
    </div>
  );
}
