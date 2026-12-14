import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { DataTable } from "@/components/ui/data-table";
import { Field, FieldList, Section } from "@/components/ui/layout";
import { DataPath } from "@/components/use-cases/data-path";
import { DemoDataPreview } from "@/components/use-cases/demo-data-preview";
import { DemoStreamPanel } from "@/components/use-cases/demo-stream-panel";
import { SurfacePreview } from "@/components/use-cases/surface-preview";
import { DEMO_STREAMS } from "@/lib/demo-streams";
import { getUseCaseById } from "@/lib/getUseCases";
import { installedPath, type Place } from "@/lib/installed-overview";
import { listInstalledUseCases } from "@/lib/use-case-installations";
import { DATASET_LIFECYCLE_STATUS_LABELS } from "@/types/use-cases";

const PLACES: Record<Place, { tool: string; kind?: "superset" | "masterportal" }> = {
  dashboard: { tool: "Superset", kind: "superset" },
  karte: { tool: "Geoportal", kind: "masterportal" },
  datensatz: { tool: "Portal" },
  "demo-daten": { tool: "Demo-Daten-Simulator" },
};

/** PLAYED: what opens behind the three big buttons of an installation. */
export default async function PlayedPlacePage({ params }: { params: Promise<{ id: string; ort: string }> }) {
  const { id, ort } = await params;
  const place = Object.hasOwn(PLACES, ort) ? PLACES[ort as Place] : undefined;
  const installation = (await listInstalledUseCases().catch(() => [])).find((entry) => entry.useCaseId === id);
  if (!place || !installation) notFound();

  const entry = await getUseCaseById(id).catch(() => undefined);
  const surfaces = entry?.endUserSurfaces ?? [];
  const surface = surfaces.find(({ kind }) => kind === place.kind);
  const howItWorks = entry?.howItWorks;
  const running = installation.status === "AVAILABLE";
  const hasStreams = id in DEMO_STREAMS;

  return (
    <main className="min-h-screen bg-muted/40">
      <header className="border-b bg-card px-6 py-3 text-sm">
        <span className="font-semibold">{place.tool}</span> <span className="text-muted-foreground">- nachgestellt im Klickdummy</span>
      </header>
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-8">
        <Link href={`/installed/${id}`} className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden className="size-4" />
          Zurück zur Installation
        </Link>
        <h1 className="text-3xl font-bold text-foreground">
          {surface?.label ?? (ort === "demo-daten" ? `Demo-Daten für „${installation.useCaseTitle}“` : installation.createdDataset.name)}
        </h1>

        {ort === "datensatz" ? (
          <Section title="Datensatz">
            <FieldList layout="columns" className="mb-8">
              <Field layout="columns" label="Status">
                {DATASET_LIFECYCLE_STATUS_LABELS[installation.status]}
              </Field>
              <Field layout="columns" label="Datenstrukturen">
                {installation.createdDataStructures.map(({ name }) => name).join(", ")}
              </Field>
            </FieldList>
            {howItWorks ? (
              <DataPath
                howItWorks={installedPath(howItWorks, installation.dataSourceMode, entry?.demoData?.contains)}
                surfaces={surfaces}
              />
            ) : null}
          </Section>
        ) : ort === "demo-daten" ? (
          <Section title="Datenströme">
            {hasStreams ? (
              <DemoStreamPanel useCaseId={id} fields={howItWorks?.fields} defaultOpen />
            ) : (
              <p className="text-sm text-muted-foreground">Enthalten: {entry?.demoData?.contains ?? "Beispieldaten des Pakets"}.</p>
            )}
          </Section>
        ) : !running ? (
          <Section>
            <p className="text-sm text-muted-foreground">Hier ist noch nichts zu sehen: Es laufen noch keine Daten in den Datensatz.</p>
          </Section>
        ) : ort === "dashboard" && hasStreams ? (
          <DemoDataPreview title={surface?.label} />
        ) : (
          <Section>
            <SurfacePreview kind={place.kind ?? "superset"} className="mb-6 h-56 rounded-md" />
            {howItWorks ? (
              <DataTable caption="Die Werte dahinter" columns={howItWorks.fields.map(({ to }) => to)} rows={howItWorks.samples} />
            ) : null}
          </Section>
        )}
      </div>
    </main>
  );
}
