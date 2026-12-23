import { Check } from "lucide-react";
import { STEPS } from "@space-holder/shared";
import { SectionHeading } from "../components/SectionHeading";

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative border-t border-line py-20 sm:py-24">
      <div className="container-x">
        <SectionHeading
          eyebrow="How it works"
          title="Three steps, one clear answer"
          description="No setup, no indexes, no background services. Point the app at a folder and it measures it right then."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <article key={step.title} className="relative card p-6">
              <div className="flex items-center gap-3">
                <span className="tabular flex h-8 w-8 items-center justify-center rounded-full border border-accent/40 bg-accent-soft text-sm font-semibold text-accent">
                  {index + 1}
                </span>
                <div className="h-px flex-1 bg-gradient-to-r from-line to-transparent" aria-hidden />
              </div>
              <h3 className="mt-4 text-base font-semibold tracking-tight text-content">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
            </article>
          ))}
        </div>

        <div className="mt-10 overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
            <div className="flex items-center gap-2 text-sm text-content">
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" aria-hidden />
              Scanning Downloads…
            </div>
            <span className="chip">Rust scanner · metadata only</span>
          </div>
          <div className="grid gap-4 px-5 py-5 sm:grid-cols-3">
            {[
              { label: "Files analysed", value: "12,480" },
              { label: "Folders analysed", value: "342" },
              { label: "Data measured", value: "86.4 GB" },
            ].map((item) => (
              <div key={item.label}>
                <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                  {item.label}
                </div>
                <div className="tabular mt-1 text-lg font-semibold text-content">{item.value}</div>
              </div>
            ))}
          </div>
          <div className="h-1 w-full bg-surface-muted">
            <div className="h-full w-2/3 rounded-r-full bg-gradient-to-r from-[#22d3ee] to-[#6366f1]" />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3 text-xs text-subtle">
            <span className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-success" aria-hidden />
              Cancel any time
            </span>
            <span>The window keeps responding while the scan runs.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
