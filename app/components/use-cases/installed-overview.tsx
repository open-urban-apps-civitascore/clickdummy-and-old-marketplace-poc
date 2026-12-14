import { BarChart3, Database, ExternalLink, Map, PlayCircle, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DataPath } from "@/components/use-cases/data-path";
import { destinations, installedPath, whatHappened, type Place } from "@/lib/installed-overview";
import type { InstalledUseCase, UseCase } from "@/types/use-cases";

const ICONS: Record<Place, LucideIcon> = {
  dashboard: BarChart3,
  karte: Map,
  datensatz: Database,
  "demo-daten": PlayCircle,
};

/**
 * What an installation brought and where to go from here: one plain sentence,
 * the ways on as big buttons, then the parts. The install dialog ends in it,
 * and the page of an installation opens with it.
 */
export function InstalledOverview({
  installation,
  entry,
}: {
  installation: InstalledUseCase;
  /** The catalogue entry; absent when it is no longer listed. */
  entry?: Pick<UseCase, "endUserSurfaces" | "howItWorks" | "demoData">;
}) {
  const surfaces = entry?.endUserSurfaces ?? [];
  return (
    <div className="flex flex-col gap-6">
      <p role="status" className="text-base leading-relaxed text-foreground">{whatHappened(installation)}</p>

      <ul className="grid gap-3 sm:auto-cols-fr sm:grid-flow-col">
        {destinations(installation, surfaces).map(({ place, label, hint, href }, index) => {
          const Icon = ICONS[place];
          return (
            <li key={place} className="flex">
              <Button
                asChild
                variant={index === 0 ? "default" : "outline"}
                className="h-auto w-full flex-col items-start justify-start gap-1 whitespace-normal px-4 py-3 text-left"
              >
                <a href={href} target="_blank" rel="noreferrer">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Icon aria-hidden className="size-5" />
                    {label}
                    <ExternalLink aria-hidden className="size-3" />
                  </span>
                  <span className="text-xs font-normal opacity-80">{hint}</span>
                </a>
              </Button>
            </li>
          );
        })}
      </ul>

      {entry?.howItWorks ? (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Das wurde eingerichtet</h3>
          <DataPath
            howItWorks={installedPath(entry.howItWorks, installation.dataSourceMode, entry.demoData?.contains)}
            surfaces={surfaces}
          />
        </div>
      ) : null}
    </div>
  );
}
