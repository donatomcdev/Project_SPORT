import { Check } from "lucide-react";

import { parseRules } from "@/lib/court";
import type { CourtInfo } from "@/lib/data/court";

/** Court rules from settings.rules_text plus the cancellation and no-show policies. */
export function RulesList({ court }: { court: CourtInfo }) {
  const rules = parseRules(court.rulesText);
  return (
    <ul className="flex flex-col gap-3">
      {rules.map((rule) => (
        <RuleItem key={rule}>{rule}</RuleItem>
      ))}
      <RuleItem id="cancelacion">
        Cancela gratis hasta {court.freeCancelHours} h antes; después se retiene el adelanto.
      </RuleItem>
      <RuleItem>Con {court.noShowBlockThreshold} inasistencias, la cuenta se bloquea.</RuleItem>
    </ul>
  );
}

function RuleItem({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <li id={id} className="flex scroll-mt-4 items-start gap-2.5 text-sm leading-[1.45] text-ink-700">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-green-100">
        <Check className="size-3.5 text-green-700" aria-hidden />
      </span>
      {children}
    </li>
  );
}
