import { FolderTree, FileSearch } from "lucide-react";
import { SectionHeading } from "../components/SectionHeading";
import { ExplorerMockup, LargestFilesMockup } from "../components/AppMockup";

const SHOWCASES = [
  {
    icon: FolderTree,
    title: "Folder hierarchy and folder sizes",
    description:
      "Every folder shows its cumulative size, its share of the parent folder and how many files live inside. Expand, collapse and drill down until you find the branch that grew out of control.",
    points: ["Cumulative sizes", "Percent of parent", "File counts per folder"],
    visual: <ExplorerMockup />,
  },
  {
    icon: FileSearch,
    title: "The largest files, ranked",
    description:
      "One table lists the biggest files found during the scan with their type, location and last modified date. Open the containing folder in one click when you want to take action yourself.",
    points: ["Sortable columns", "Filter by file type", "Open containing folder"],
    visual: <LargestFilesMockup />,
  },
];

export function Showcase() {
  return (
    <section id="preview" className="relative border-t border-line py-20 sm:py-24">
      <div className="container-x">
        <SectionHeading
          eyebrow="Application preview"
          title="See exactly where the space went"
          description="These are the real screens from the desktop app: scan results, the folder tree and the largest-files table, populated with a typical user folder."
        />

        <div className="mt-14 space-y-16">
          {SHOWCASES.map((item, index) => {
            const Icon = item.icon;
            const reversed = index % 2 === 1;
            const copy = (
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface-muted text-accent">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-content">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.description}</p>
                <ul className="mt-5 space-y-2">
                  {item.points.map((point) => (
                    <li key={point} className="flex items-center gap-2 text-sm text-muted">
                      <span className="h-1 w-1 rounded-full bg-accent" aria-hidden />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            );

            return (
              <div
                key={item.title}
                className={`grid items-center gap-8 ${
                  reversed
                    ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]"
                    : "xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]"
                }`}
              >
                {reversed ? (
                  <>
                    <div>{item.visual}</div>
                    {copy}
                  </>
                ) : (
                  <>
                    {copy}
                    <div>{item.visual}</div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
