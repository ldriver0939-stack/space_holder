interface ProgressBarProps {
  /** 0..1, or null for an indeterminate bar (total size unknown while scanning). */
  value: number | null;
  className?: string;
  tone?: "accent" | "violet";
}

export function ProgressBar({ value, className = "", tone = "accent" }: ProgressBarProps) {
  const clamped = value === null ? null : Math.max(0, Math.min(1, value));
  return (
    <div
      className={`relative h-2 w-full overflow-hidden rounded-full bg-surface-muted ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped === null ? undefined : Math.round(clamped * 100)}
    >
      {clamped === null ? (
        <div className="shimmer absolute inset-0 rounded-full bg-accent-soft" />
      ) : (
        <div
          className="h-full rounded-full transition-[width] duration-300 ease-out"
          style={{
            width: `${clamped * 100}%`,
            backgroundImage:
              tone === "violet"
                ? "linear-gradient(90deg, var(--violet), var(--indigo))"
                : "linear-gradient(90deg, var(--accent), var(--indigo))",
          }}
        />
      )}
    </div>
  );
}
