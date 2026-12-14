import { PlayCircle, Trash2, Zap } from "lucide-react";

import { DataTable } from "@/components/ui/data-table";
import { Panel } from "@/components/ui/layout";
import type { DemoData, HowItWorks } from "@/types/use-cases";

/**
 * Bundled sample data, stated as a FACT, not as a call to action: the choice
 * is in step 1 of the install dialog. Only for entries that declare demo data.
 */
export function DemoDataHighlight({ demoData, howItWorks }: { demoData: DemoData; howItWorks?: HowItWorks }) {
  return (
    <Panel
      title="Demo-Daten enthalten"
      icon={<PlayCircle aria-hidden className="size-4" />}
      tone="usecase"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Dieser Anwendungsfall bringt Beispieldaten mit. Beim Installieren können Sie wählen, ob
            Sie damit starten - das fertige Ergebnis ist dann sofort mit Daten gefüllt, und ob Sie
            eigene Sensoren anbinden, entscheiden Sie später.
            {demoData.contains ? (
              <>
                {" "}
                Enthalten: <span className="font-medium text-foreground">{demoData.contains}</span>.
              </>
            ) : null}
          </p>
          {demoData.note ? (
            <p className="mt-2 text-sm text-muted-foreground">{demoData.note}</p>
          ) : null}

          {howItWorks ? (
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium text-foreground">Beispieldaten</p>
              <DataTable
                caption="Beispieldaten, wie sie am Ende aussehen"
                columns={howItWorks.fields.map(({ to }) => to)}
                rows={howItWorks.samples}
              />
            </div>
          ) : null}

          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            <Point icon={Zap} label="Keine Sensoren nötig" />
            <Point icon={PlayCircle} label="In Minuten startklar" />
            <Point icon={Trash2} label="Rückstandsfrei entfernbar" />
          </ul>
        </div>
      </div>
    </Panel>
  );
}

function Point({
  icon: Icon,
  label,
}: {
  icon: typeof PlayCircle;
  label: string;
}) {
  return (
    <li className="flex items-center gap-2 text-xs text-muted-foreground">
      <Icon aria-hidden className="size-4 shrink-0" />
      {label}
    </li>
  );
}
