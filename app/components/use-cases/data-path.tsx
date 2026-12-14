import { Database, MonitorCheck, Radio, Workflow } from "lucide-react";

import { Chain } from "@/components/ui/chain";
import { END_USER_SURFACE_KIND_LABELS, type EndUserSurface, type HowItWorks } from "@/types/use-cases";

const listOf = new Intl.ListFormat("de", { type: "conjunction" });

/** The way of the data as one picture: source, pipeline, storage, and where people see it. */
export function DataPath({
  howItWorks: { source, pipeline, storage },
  surfaces,
}: {
  howItWorks: Pick<HowItWorks, "source" | "pipeline" | "storage">;
  surfaces: Pick<EndUserSurface, "kind" | "label">[];
}) {
  const steps = [
    { key: "source", icon: Radio, label: "Datenquelle", ...source },
    { key: "pipeline", icon: Workflow, label: "Pipeline", ...pipeline },
    { key: "storage", icon: Database, label: "Gespeichert als", ...storage },
    ...(surfaces.length > 0
      ? [
          {
            key: "surfaces",
            icon: MonitorCheck,
            label: "Zu sehen in",
            title: listOf.format([...new Set(surfaces.map(({ kind }) => END_USER_SURFACE_KIND_LABELS[kind]))]),
            note: surfaces[0].label,
          },
        ]
      : []),
  ];

  return (
    <Chain
      direction="row"
      steps={steps.map(({ key, icon, label, title, note }) => ({
        key,
        icon,
        content: (
          <>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-0.5 hyphens-auto break-words text-sm font-semibold leading-snug text-foreground">{title}</p>
            {note ? <p className="mt-1 hyphens-auto break-words text-xs leading-relaxed text-muted-foreground">{note}</p> : null}
          </>
        ),
      }))}
    />
  );
}
