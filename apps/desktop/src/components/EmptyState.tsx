import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  actions,
  footer,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "px-6 py-10" : "px-6 py-16"
      }`}
    >
      <div className="relative mb-5">
        <div
          className="absolute inset-0 -z-10 rounded-2xl blur-2xl"
          style={{ background: "var(--accent-soft)" }}
        />
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface-muted text-accent">
          {icon}
        </div>
      </div>
      <h3 className="text-base font-semibold tracking-tight text-content">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {actions && <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{actions}</div>}
      {footer && <div className="mt-6 text-xs text-subtle">{footer}</div>}
    </div>
  );
}
