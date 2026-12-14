import { DataTable } from "@/components/ui/data-table";
import { Section } from "@/components/ui/layout";
import { DataPath } from "@/components/use-cases/data-path";
import type { UseCase } from "@/types/use-cases";

/** „So funktioniert es“: the way of the data, then which value arrives and what becomes of it. */
export function HowItWorksSection({ useCase }: { useCase: UseCase }) {
  const { howItWorks, endUserSurfaces } = useCase;
  if (!howItWorks) return null;

  return (
    <Section
      id="ablauf"
      title="So funktioniert es"
      lead="Der Weg der Daten, von der Quelle bis zu dem, was Sie am Ende sehen."
    >
      <DataPath howItWorks={howItWorks} surfaces={endUserSurfaces} />

      <h3 className="mb-3 mt-8 text-sm font-semibold text-foreground">Was hineingeht und was am Ende da ist</h3>
      <FieldTable howItWorks={howItWorks} />
    </Section>
  );
}

export function FieldTable({ howItWorks: { fields, samples } }: { howItWorks: NonNullable<UseCase["howItWorks"]> }) {
  return (
    <DataTable
      caption="Welcher Wert ankommt, wie er am Ende heißt, und ein Beispiel"
      columns={["Was hineingeht", "Was am Ende da ist", "Beispiel"]}
      rows={fields.map(({ from, to }, index) => [
        from ? (
          <code key="from" className="font-mono text-xs text-muted-foreground">
            {from}
          </code>
        ) : (
          <span key="from" className="text-xs text-muted-foreground">
            kommt in der Pipeline dazu
          </span>
        ),
        to,
        samples[0][index],
      ])}
    />
  );
}
