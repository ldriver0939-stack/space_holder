import {
  ArrowDownWideNarrow,
  FileSearch,
  FolderOpen,
  FolderTree,
  PieChart,
  ShieldCheck,
} from "lucide-react";
import { FEATURES } from "@space-holder/shared";
import { SectionHeading } from "../components/SectionHeading";

const ICONS = {
  chart: PieChart,
  sort: ArrowDownWideNarrow,
  files: FileSearch,
  folder: FolderOpen,
  tree: FolderTree,
  shield: ShieldCheck,
} as const;

export function Features() {
  return (
    <section id="features" className="relative border-t border-line py-20 sm:py-24">
      <div className="container-x">
        <SectionHeading
          eyebrow="Features"
          title="Everything you need to find the space hogs"
          description="A focused toolset for one job: showing you which folders and files are using your disk — without a learning curve."
        />

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = ICONS[feature.icon];
            return (
              <article
                key={feature.id}
                className="card card-hover group p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface-muted text-accent transition-colors group-hover:border-accent/40">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="mt-4 text-[0.95rem] font-semibold tracking-tight text-content">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
