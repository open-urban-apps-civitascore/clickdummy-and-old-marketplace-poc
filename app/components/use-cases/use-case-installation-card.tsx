import { UsersRound } from "lucide-react";

import { ActivateInstalledUseCaseButton } from "@/components/use-cases/activate-installed-use-case-button";
import { Badge } from "@/components/ui/badge";
import { DemoDataPreview } from "@/components/use-cases/demo-data-preview";
import { DemoStreamPanel } from "@/components/use-cases/demo-stream-panel";
import { Field, FieldList } from "@/components/ui/layout";
import { InstalledOverview } from "@/components/use-cases/installed-overview";
import { ProvidedSurfaces } from "@/components/use-cases/provided-surfaces";
import { RemoveInstalledUseCaseButton } from "@/components/use-cases/remove-installed-use-case-button";
import { SwitchDataSourceButton } from "@/components/use-cases/switch-data-source-button";
import { DeprecatedNotice } from "@/components/use-cases/use-case-status";
import { DEMO_STREAMS } from "@/lib/demo-streams";
import {
  DATASET_LIFECYCLE_STATUS_LABELS,
  type InstalledUseCase,
  type UseCase,
} from "@/types/use-cases";

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function UseCaseInstallationCard({
  installation,
  entry,
}: {
  installation: InstalledUseCase;
  /** The catalogue entry, if it is still listed: what it provides, and whether it was retired since. */
  entry?: UseCase;
}) {
  const surfaces = entry?.provides ?? [];
  const deprecation = entry?.deprecated;
  return (
    <article className="flex flex-col gap-4 rounded-md border bg-card p-5">
      {deprecation ? <DeprecatedNotice deprecation={deprecation} /> : null}
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
        <div>
          {/* The card is the whole subject of its detail page, so it owns the
              page's only h1 — at the catalog detail page's title scale. */}
          <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
            {installation.useCaseTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{entry?.summary ?? installation.createdDataset.description}</p>
        </div>
        <div className="flex w-full flex-row flex-wrap items-center gap-3 sm:w-auto sm:flex-col sm:items-end">
          <Badge>{DATASET_LIFECYCLE_STATUS_LABELS[installation.status]}</Badge>
          <ActivateInstalledUseCaseButton
            useCaseId={installation.useCaseId}
            status={installation.status}
          />
          {/* No "Beitragen" here: on a card that shows nothing about local
              adaptations the link reads as re-uploading what was just
              downloaded. Contributing starts from the sidebar's own entry. */}
          <RemoveInstalledUseCaseButton useCaseId={installation.useCaseId} />
        </div>
      </div>

      <InstalledOverview installation={installation} entry={entry} />

      {/* The generator controls, directly under the header like in the real
          PoC: whether data flows is the first operational question. Renders
          nothing for use cases that bundle no simulations. */}
      {installation.dataSourceMode === "demo" ? (
        <DemoStreamPanel useCaseId={installation.useCaseId} fields={entry?.howItWorks?.fields} />
      ) : null}

      {/* Once the use case is live, show the working thing rather than an empty
          shell. The preview is drawn for traffic counts, so only where they run. */}
      {installation.status === "AVAILABLE" &&
        installation.useCaseId in DEMO_STREAMS &&
        surfaces.some((surface) => surface.kind === "dashboard") ? (
        <DemoDataPreview
          title={
            surfaces.find((surface) => surface.kind === "dashboard")?.label ??
            "Messwerte im Wochenverlauf"
          }
        />
      ) : null}

      <ProvidedSurfaces
        surfaces={surfaces}
        datasetId={installation.id}
        isDemoData={installation.dataSourceMode === "demo"}
        title="Schnittstellen dieser Installation"
      />

      {/* The step from trial to production: swap the source, keep everything
          that was configured around it. Only offered while on demo data. */}
      {installation.dataSourceMode === "demo" ? (
        <SwitchDataSourceButton datasetName={installation.createdDataset.name} />
      ) : null}

      {installation.installAnswers && Object.keys(installation.installAnswers).length > 0 ? (
        <section className="rounded-md border bg-background p-4">
          <p className="text-sm font-medium text-foreground">Angaben bei der Installation</p>
          <dl className="mt-2 flex flex-col gap-2">
            {Object.entries(installation.installAnswers).map(([question, answer]) => (
              <div key={question} className="text-xs">
                <dt className="text-muted-foreground">{question}</dt>
                <dd className="mt-0.5 font-medium text-foreground">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {installation.roleAssignments && Object.keys(installation.roleAssignments).length > 0 ? (
        <section className="rounded-md border bg-background p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <UsersRound className="size-4" />
            <span>Zugewiesene Rollen</span>
          </div>
          <dl className="mt-2 flex flex-col gap-2">
            {Object.entries(installation.roleAssignments).map(([role, group]) => (
              <div key={role} className="flex flex-wrap items-baseline gap-2 text-xs">
                <dt className="font-medium text-foreground">{role}</dt>
                <dd className="text-muted-foreground">→ {group}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">
            Zuordnung im Marketplace erfasst — die Berechtigungen selbst verwaltet das Portal.
          </p>
        </section>
      ) : null}

      <section aria-labelledby="installation-facts" className="border-t pt-4">
        <h2 id="installation-facts" className="mb-3 text-sm font-semibold text-muted-foreground">
          Technische Angaben
        </h2>
        <FieldList layout="columns">
          <Field layout="columns" label="Installiert">
            {formatTimestamp(installation.installedAt)}
          </Field>
          <Field layout="columns" label="Datensatz">
            {installation.createdDataset.name}
          </Field>
          <Field layout="columns" label="Datenstrukturen">
            {installation.createdDataStructures.map(({ name }) => name).join(", ")}
          </Field>
          <Field layout="columns" label="Kennung im Portal">
            <span className="break-all font-mono text-xs">{installation.id}</span>
          </Field>
        </FieldList>
      </section>

      {/* {installation.provisioningTrace ? (
        <details className="rounded-md border bg-background p-4">
          <summary className="cursor-pointer text-sm font-medium text-foreground">
            Provisionierungsprotokoll anzeigen
          </summary>
          <p className="mt-2 text-xs text-muted-foreground">
            Aufrufreihenfolge gegen das Portal-Backend ({formatTimestamp(installation.provisioningTrace.provisionedAt)})
          </p>
          <ol className="mt-3 flex flex-col gap-1">
            {installation.provisioningTrace.steps.map((traceStep, index) => (
              <li
                key={`${traceStep.method}-${traceStep.path}-${index}`}
                className="flex items-center gap-3 rounded-md bg-muted/50 px-3 py-2 text-xs"
              >
                <span className="w-5 shrink-0 text-right font-mono text-muted-foreground">
                  {index + 1}
                </span>
                <Badge
                  variant="outline"
                  className="w-14 shrink-0 justify-center font-mono text-[11px]"
                >
                  {traceStep.status}
                </Badge>
                <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                  {traceStep.label}
                </span>
                <span className="hidden shrink-0 font-mono text-muted-foreground sm:inline">
                  {traceStep.method} {traceStep.path}
                </span>
              </li>
            ))}
          </ol>
        </details>
      ) : null} */}
    </article>
  );
}
