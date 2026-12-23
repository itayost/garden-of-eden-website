/** Whose form or report is open, and what can be done with it. */
export function PanelHeader({
  title,
  subtitle,
  actions,
}: {
  title: React.ReactNode;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="break-words text-[22px] font-extrabold leading-snug">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}
