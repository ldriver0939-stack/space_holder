import type { ReactNode } from "react";
import type { ScanStatus } from "../hooks/useScanController";

const STATUS_META: Record<ScanStatus, { label: string; dot: string; text: string }> = {
  idle: { label: "Ready", dot: "bg-subtle", text: "text-muted" },
  ready: { label: "Folder selected", dot: "bg-accent", text: "text-accent" },
  scanning: { label: "Scanning", dot: "bg-accent animate-pulse", text: "text-accent" },
  complete: { label: "Scan complete", dot: "bg-success", text: "text-success" },
  cancelled: { label: "Scan cancelled", dot: "bg-warning", text: "text-warning" },
  error: { label: "Something went wrong", dot: "bg-danger", text: "text-danger" },
};

interface TopBarProps {
  title: string;
  subtitle?: ReactNode;
  status: ScanStatus;
  actions?: ReactNode;
}

export function TopBar({ title, subtitle, status, actions }: TopBarProps) {
  const meta = STATUS_META[status];
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-3.5">
      <div className="min-w-0">
        <h1 className="text-base font-semibold tracking-tight text-content">{title}</h1>
        {subtitle && <p className="mt-0.5 truncate text-xs text-subtle">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        <span className={`chip border-transparent bg-surface-muted ${meta.text}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden />
          {meta.label}
        </span>
        {actions}
      </div>
    </header>
  );
}
