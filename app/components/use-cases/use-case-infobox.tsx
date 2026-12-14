import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, InfoBox, InfoGroup, NeutralBadge } from "@/components/ui/layout";
import { AdopterSummary } from "@/components/use-cases/adopters";
import { TierExplainer } from "@/components/use-cases/tier-explainer";
import { formatCatalogDate } from "@/lib/catalog-recency";
import { cn } from "@/lib/utils";
import { TRANSFERABILITY_HINTS, TRANSFERABILITY_LABELS } from "@/types/curation-tier";
import {
  collaborationLabel,
  COST_BAND_LABELS,
  EFFORT_BAND_LABELS,
  IMPLEMENTATION_LABELS,
  USE_CASE_STATUS_HINTS,
  USE_CASE_STATUS_LABELS,
} from "@/types/implementation";
import { type UseCase } from "@/types/use-cases";

/**
 * The facts that decide an entry, beside the content (Ewa, 2026-09-22). Short on purpose: technical facts live
 * at the end of the page. Four groups, one question each: how sound, who stands behind it, what it costs, how
 * current. No actions: the install button stays in the hero.
 */
export function UseCaseInfobox({ useCase }: { useCase: UseCase }) {
  const { trust, implementation, adopters } = useCase;
  const resources = implementation?.resources;
  const status = implementation?.status;
  const operatorName = implementation?.operator ?? useCase.publisher;
  // A group with no content should not get a heading either.
  const hasResources = Boolean(
    resources?.setupCost ||
    resources?.runningCost ||
    resources?.effortBand ||
    resources?.funding,
  );
  const hasDates = Boolean(useCase.softwareUpdatedAt || useCase.updatedAt);

  return (
    <InfoBox title="Auf einen Blick" label="Steckbrief">
      <InfoGroup label="Einordnung">
        <TierExplainer tier={useCase.curationTier} showRevocable />

        {status ? (
          <Field
            label={IMPLEMENTATION_LABELS.status}
            explanation={USE_CASE_STATUS_HINTS[status]}
            explainedValue={USE_CASE_STATUS_LABELS[status]}
          >
            {USE_CASE_STATUS_LABELS[status]}
          </Field>
        ) : null}

        {/* A fact about the content, so neutral: the tier colours stay with the tier (§4.1). */}
        {useCase.transferability ? (
          <Field
            label="Übertragbarkeit"
            explanation={TRANSFERABILITY_HINTS[useCase.transferability]}
            explainedValue={TRANSFERABILITY_LABELS[useCase.transferability]}
          >
            {TRANSFERABILITY_LABELS[useCase.transferability]}
          </Field>
        ) : null}

        {/* Stage and since-when stay in the section below. */}
        <Field
          label="Nachnutzende"
          hint={adopters.length > 0 ? "Nach eigener Angabe" : undefined}
        >
          {adopters.length > 0 ? (
            <AdopterSummary adopters={adopters} />
          ) : (
            <span className="text-muted-foreground">Noch keine gemeldet</span>
          )}
        </Field>

        {/* Whether it can be tried before any own data exists (feedback
            2026-10-03). Only the fact: what the sample data contains stays in
            the demo-data panel, so the box does not repeat it. */}
        <Field label="Ausprobieren">
          {useCase.demoData ? "Kommt mit Demo-Daten" : <span className="text-muted-foreground">Nur mit eigenen Daten</span>}
        </Field>
      </InfoGroup>

      {/* Group 2 — who do you call if you want to rebuild it? */}
      <InfoGroup label="Wer dahintersteht">
        <Field label={IMPLEMENTATION_LABELS.operator}>
          {implementation?.operatorOrg ? (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-auto min-h-8 max-w-full whitespace-normal py-1.5 text-left"
            >
              <Link href={`/marketplace/organisationen/${implementation.operatorOrg}`}>
                {operatorName}
                <ChevronRight aria-hidden />
              </Link>
            </Button>
          ) : (
            operatorName
          )}
        </Field>

        <List
          label={IMPLEMENTATION_LABELS.stakeholders}
          items={implementation?.parties?.stakeholders}
        />
        <List
          label={IMPLEMENTATION_LABELS.serviceProviders}
          items={implementation?.parties?.serviceProviders}
        />

        {/* Omitted entirely when nothing is on record (Ewa, 2026-09-23) — a row
            reading „keine Ansprechperson benannt" spends a line to say nothing.
            Falls back from a named person to the maintainer's public contact.
            An e-mail alone is enough: the name is often in it. */}
        {trust?.contactPerson || trust?.maintainer?.contactUrl ? (
          <Field label="Kontakt">
            {trust.contactPerson ? (
              <>
                {trust.contactPerson.name ? (
                  <span className="block">{trust.contactPerson.name}</span>
                ) : null}
                {trust.contactPerson.role ? (
                  <span className="block text-xs text-muted-foreground">
                    {trust.contactPerson.role}
                  </span>
                ) : null}
                {trust.contactPerson.email ? (
                  <a
                    href={`mailto:${trust.contactPerson.email}`}
                    className={cn(
                      "block break-all text-primary underline-offset-2 hover:underline",
                      trust.contactPerson.name && "text-xs",
                    )}
                  >
                    {trust.contactPerson.email}
                  </a>
                ) : null}
                {trust.contactPerson.phone ? (
                  <span className="block text-xs text-muted-foreground">
                    {trust.contactPerson.phone}
                  </span>
                ) : null}
              </>
            ) : trust.maintainer?.contactUrl ? (
              <a
                href={trust.maintainer.contactUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
              >
                Über {trust.maintainer.name}
                <ExternalLink className="size-3" />
              </a>
            ) : null}
          </Field>
        ) : null}
        {/* Structured rather than free text, so "looking for partners" is a filter. */}
        {implementation?.collaboration ? (
          <Field
            label={IMPLEMENTATION_LABELS.collaboration}
            hint={implementation.collaboration.wanted ? implementation.collaboration.seeking : undefined}
          >
            {collaborationLabel(implementation.collaboration.wanted)}
          </Field>
        ) : null}
      </InfoGroup>

      {/* Group 3 — build and run costs kept apart: a project budget can invest
          once, but the running cost has to be carried by the regular budget. */}
      {hasResources ? (
        <InfoGroup label="Kosten und Aufwand">
          {resources?.setupCost ? (
            <Field label={IMPLEMENTATION_LABELS.setupCost}>
              <NeutralBadge>
                {stripBandPrefix(COST_BAND_LABELS[resources.setupCost])}
              </NeutralBadge>
            </Field>
          ) : null}
          {resources?.runningCost ? (
            <Field label={IMPLEMENTATION_LABELS.runningCost}>
              <NeutralBadge>
                {stripBandPrefix(COST_BAND_LABELS[resources.runningCost])}
              </NeutralBadge>
            </Field>
          ) : null}
          {resources?.effortBand ? (
            <Field label={IMPLEMENTATION_LABELS.effort} hint={resources.note}>
              <NeutralBadge>
                {stripBandPrefix(EFFORT_BAND_LABELS[resources.effortBand])}
              </NeutralBadge>
            </Field>
          ) : null}
          {resources?.funding ? (
            <Field label={IMPLEMENTATION_LABELS.funding}>
              {resources.funding}
            </Field>
          ) : null}
        </InfoGroup>
      ) : null}

      {/* Group 4 — is this still alive? Two dates: the software can move
          while the entry sleeps, and the other way round. */}
      {hasDates ? (
        <InfoGroup label="Aktualität">
          {useCase.softwareUpdatedAt ? (
            <Field label="Letztes Software-Update" explanation="Letzte Änderung im Code-Repository.">
              {formatCatalogDate(useCase.softwareUpdatedAt)}
            </Field>
          ) : null}
          {useCase.updatedAt ? (
            <Field label="Eintrag aktualisiert">
              {formatCatalogDate(useCase.updatedAt)}
            </Field>
          ) : null}
        </InfoGroup>
      ) : null}

    </InfoBox>
  );
}

/** "M — unter 10.000 €" → "unter 10.000 €". */
const stripBandPrefix = (label: string) => label.replace(/^\w+ — /, "");

function List({
  label,
  items,
}: {
  label: string;
  items: string[] | undefined;
}) {
  if (!items || items.length === 0) return null;
  return (
    <Field label={label}>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </Field>
  );
}
