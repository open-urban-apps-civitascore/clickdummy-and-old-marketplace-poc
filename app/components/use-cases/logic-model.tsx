import { AppWindow, Coins, Flag, Sprout, type LucideIcon } from "lucide-react";

import { Chain } from "@/components/ui/chain";
import { Section } from "@/components/ui/layout";
import { LOGIC_MODEL_STEPS } from "@/types/implementation";
import { type UseCase } from "@/types/use-cases";

const ICONS: Record<(typeof LOGIC_MODEL_STEPS)[number]["key"], LucideIcon> = {
  input: Coins,
  output: AppWindow,
  outcome: Sprout,
  impact: Flag,
};

/** What the use case changes: the four steps of the field, each explained by its question. One point per line of the entry. */
export function LogicModel({ useCase }: { useCase: UseCase }) {
  const logicModel = useCase.implementation?.logicModel;
  const steps = LOGIC_MODEL_STEPS.map(({ key, term, question }) => ({
    key,
    term,
    question,
    points: (logicModel?.[key] ?? "").split("\n").map((point) => point.trim()).filter(Boolean),
  })).filter(({ points }) => points.length > 0);

  if (steps.length === 0) return null;

  return (
    <Section id="wirkung" title="Was dieser Anwendungsfall bewirkt">
      <Chain
        steps={steps.map(({ key, term, question, points }) => ({
          key,
          icon: ICONS[key],
          content: (
            <>
              <h3 className="text-sm font-semibold text-foreground">{term}</h3>
              <p className="text-xs text-muted-foreground">{question}</p>
              <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-4 text-sm leading-relaxed text-muted-foreground marker:text-muted-foreground/50">
                {points.map((point, index) => (
                  <li key={index}>{point}</li>
                ))}
              </ul>
            </>
          ),
        }))}
      />
    </Section>
  );
}
