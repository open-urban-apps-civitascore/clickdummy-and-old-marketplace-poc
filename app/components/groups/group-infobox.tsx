import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, InfoBox, InfoGroup } from "@/components/ui/layout";
import { formatCatalogDate } from "@/lib/catalog-recency";
import { GROUP_TEXT, isInstallable } from "@/lib/groups";
import type { UseCaseGroup } from "@/types/repo-list";
import type { UseCase } from "@/types/use-cases";

/** The group's „Auf einen Blick“, built like the use case's. */
export function GroupInfobox({
  group,
  members,
  categories,
  installedCount,
}: {
  group: UseCaseGroup;
  members: UseCase[];
  categories: string[];
  installedCount: number;
}) {
  const total = group.members.length;
  const optional = group.members.filter((member) => member.optional).length;
  const installable = members.filter(isInstallable).length;
  const added = formatCatalogDate(group.addedAt);
  const updated = formatCatalogDate(group.updatedAt);

  return (
    <InfoBox title="Auf einen Blick" label="Steckbrief">
      <InfoGroup label="Einordnung">
        <Field label="Anwendungsfälle" hint={optional ? `${optional} davon optional` : undefined}>
          {total}
        </Field>
        <Field
          label="Installierbar"
          hint={installable < total ? "Die anderen sind nur beschrieben: ein Paket gibt es für sie noch nicht." : undefined}
        >
          {installable === total ? "Alle" : `${installable} von ${total}`}
        </Field>
        <Field label="Hier installiert">{installedCount ? `${installedCount} von ${total}` : "Noch keiner"}</Field>
        {categories.length ? (
          <Field label="Themengebiet">
            <ul className="flex flex-col gap-0.5">
              {categories.map((category) => (
                <li key={category}>{category}</li>
              ))}
            </ul>
          </Field>
        ) : null}
      </InfoGroup>

      <InfoGroup label="Wer dahintersteht">
        <Field label="Herausgeber">
          {group.publisherOrg ? (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-auto min-h-8 max-w-full whitespace-normal py-1.5 text-left"
            >
              <Link href={`/marketplace/organisationen/${group.publisherOrg}`}>
                {group.publisher}
                <ChevronRight aria-hidden />
              </Link>
            </Button>
          ) : (
            group.publisher
          )}
        </Field>
        {group.contact ? (
          <Field label="Kontakt">
            {group.contact.name ? <span className="block">{group.contact.name}</span> : null}
            <a href={`mailto:${group.contact.email}`} className="break-words text-primary underline-offset-2 hover:underline">
              {group.contact.email}
            </a>
          </Field>
        ) : null}
      </InfoGroup>

      {added || updated ? (
        <InfoGroup label="Im Katalog">
          {added ? <Field label="Aufgenommen">{added}</Field> : null}
          {updated ? <Field label="Eintrag aktualisiert">{updated}</Field> : null}
        </InfoGroup>
      ) : null}

      <p className="mt-4 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
        {GROUP_TEXT.explain} Ein eigenes Siegel hat ein Projekt nicht: jeder Anwendungsfall trägt seins.
      </p>
    </InfoBox>
  );
}
