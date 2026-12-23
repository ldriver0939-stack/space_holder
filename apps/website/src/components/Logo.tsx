const SEGMENTS = [
  { fraction: 0.3, color: "var(--accent)" },
  { fraction: 0.24, color: "var(--indigo)" },
  { fraction: 0.18, color: "var(--violet)" },
  { fraction: 0.18, color: "var(--subtle)" },
];

const GAP_FRACTION = 0.025;
const RADIUS = 13;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function LogoMark({ size = 34 }: { size?: number }) {
  let offset = 0;
  const circles = SEGMENTS.map((segment, index) => {
    const length = Math.max(0, segment.fraction - GAP_FRACTION) * CIRCUMFERENCE;
    const circle = (
      <circle
        key={index}
        cx="24"
        cy="24"
        r={RADIUS}
        fill="none"
        stroke={segment.color}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
        strokeDashoffset={-(offset + (GAP_FRACTION * CIRCUMFERENCE) / 2)}
        transform="rotate(-90 24 24)"
      />
    );
    offset += segment.fraction * CIRCUMFERENCE;
    return circle;
  });

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Where Did My Disk Space Go? logo"
    >
      <rect width="48" height="48" rx="11" fill="#0a1120" />
      <rect
        x="0.5"
        y="0.5"
        width="47"
        height="47"
        rx="10.5"
        fill="none"
        stroke="rgba(148,163,184,0.22)"
      />
      {circles}
      <circle cx="24" cy="24" r="2.4" fill="#e2e8f0" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="text-[0.95rem] font-semibold leading-tight tracking-tight text-content">
        Where Did My
        <br />
        Disk Space Go?
      </span>
    </span>
  );
}
