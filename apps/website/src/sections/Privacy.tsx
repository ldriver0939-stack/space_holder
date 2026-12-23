import { EyeOff, HardDrive, Lock, ShieldCheck, WifiOff } from "lucide-react";
import { PRIVACY_POINTS } from "@space-holder/shared";
import { SectionHeading } from "../components/SectionHeading";

const GUARANTEES = [
  {
    icon: HardDrive,
    title: "Scanned on your machine",
    body: "The Rust scanner walks your folders locally and adds up sizes from file metadata.",
  },
  {
    icon: WifiOff,
    title: "No network calls",
    body: "The desktop app does not send scan data anywhere and needs no connection to work.",
  },
  {
    icon: EyeOff,
    title: "No file contents",
    body: "Only names, sizes and timestamps are read. Your documents are never opened or inspected.",
  },
];

export function Privacy() {
  return (
    <section id="privacy" className="relative border-t border-line py-20 sm:py-24">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(40rem 20rem at 85% 20%, rgba(52,211,153,0.08), transparent 60%)",
        }}
        aria-hidden
      />
      <div className="container-x relative grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Privacy"
            title="Your Files Stay Yours."
            description="A disk analyser sees the inside of your computer, so it should never need to phone home. This one doesn't."
          />

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {PRIVACY_POINTS.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted"
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          {GUARANTEES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="card flex gap-4 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-muted text-success">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-content">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
                </div>
              </div>
            );
          })}
          <div className="flex items-start gap-2 rounded-xl border border-line bg-surface-muted px-4 py-3 text-xs text-subtle">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />
            The app asks for access only to the folder you pick, using the operating system&apos;s own
            folder picker.
          </div>
        </div>
      </div>
    </section>
  );
}
