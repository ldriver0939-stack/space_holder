import type { ReactNode } from "react";

interface StatProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  accent?: "default" | "accent" | "violet";
}

const ACCENT_STYLES: Record<NonNullable<StatProps["accent"]>, string> = {
  default: "text-muted",
  accent: "text-accent",
  violet: "text-violet",
};

export function Stat({ label, value, hint, icon, accent = "default" }: StatProps) {
  return (
    <div className="panel px-4 py-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="label">{label}</span>
        {icon && <span className={ACCENT_STYLES[accent]}>{icon}</span>}
      </div>
      <div className="tabular mt-2 text-xl font-semibold tracking-tight text-content">
        {value}
      </div>
      {hint && <div className="mt-0.5 truncate text-xs text-subtle">{hint}</div>}
    </div>
  );
}
