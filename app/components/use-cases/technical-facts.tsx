import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";

import { Field, FieldList } from "@/components/ui/layout";
import { formatCatalogDate } from "@/lib/catalog-recency";
import { INSTALL_PATH_LABELS } from "@/types/curation-tier";
import { IMPLEMENTATION_LABELS } from "@/types/implementation";
import { type UseCase } from "@/types/use-cases";

/** The technical and formal facts: small print at the very end of the page, for those who look for them. */
export function TechnicalFacts({ useCase }: { useCase: UseCase }) {
  const { implementation, trust, requirements, deploymentRef, includedArtifacts } = useCase;
  const named = (kind: string) => includedArtifacts.filter((artifact) => artifact.kind === kind).map(({ title }) => title);

  const facts: [label: string, value: ReactNode][] = [
    [IMPLEMENTATION_LABELS.stack, implementation?.stack?.join(", ")],
    ["Datensatz", named("dataset").join(", ")],
    ["Datenstrukturen", named("datastructure").join(", ")],
    ["Schnittstellen", useCase.provides.map(({ label, standard }) => (standard ? `${label} (${standard})` : label)).join(", ")],
    ["Läuft mit", useCase.compatibility.map((version) => `Core ${version}`).join(", ")],
    ["Benötigte Plattform-Komponenten", requirements?.components.join(", ")],
    ["Benötigte Konnektoren", requirements?.connectors.join(", ")],
    ["Installationsweg", useCase.installPath === "portal" ? undefined : INSTALL_PATH_LABELS[useCase.installPath]],
    ["Lizenz", trust?.license],
    [
      "Quelle",
      deploymentRef ? (
        <SourceLink href={deploymentRef.url}>{deploymentRef.releaseTag ?? deploymentRef.ref.slice(0, 12)}</SourceLink>
      ) : undefined,
    ],
    [
      IMPLEMENTATION_LABELS.reference,
      implementation?.reference ? (
        <SourceLink href={implementation.reference.url}>{implementation.reference.source ?? "Zur Quelle"}</SourceLink>
      ) : undefined,
    ],
    ["Geprüft von", trust?.curatedBy && (trust.curatedAt ? `${trust.curatedBy} (${formatCatalogDate(trust.curatedAt)})` : trust.curatedBy)],
    ["Im Katalog seit", useCase.addedAt && formatCatalogDate(useCase.addedAt)],
    ["CORE-Datensatz", includedArtifacts.length > 0 ? <span className="break-all font-mono text-xs">{useCase.modelForge.datasetId}</span> : undefined],
  ];

  return (
    <section aria-labelledby="eckdaten-title" className="border-t pt-4">
      <h2 id="eckdaten-title" className="mb-3 text-xs font-medium text-muted-foreground">
        Technische Eckdaten
      </h2>
      <FieldList layout="columns" size="small">
        {facts.map(([label, value]) =>
          value ? (
            <Field key={label} layout="columns" label={label}>
              {value}
            </Field>
          ) : null,
        )}
      </FieldList>
    </section>
  );
}

function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
      {children}
      <ExternalLink aria-hidden className="size-3" />
    </a>
  );
}
