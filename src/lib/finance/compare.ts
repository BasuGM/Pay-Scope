import type { CompensationDraft } from "./compensation";
import { projectNet, type NetResult } from "./net";
import type { TaxChoice } from "./taxable";
import { moneyError } from "./money";

export interface OfferProjection {
  ok: true;
  net: Extract<NetResult, { ok: true }>;
  annualLivingPaise: number;
  relocationPaise: number;
  recurringSavingsPaise: number;
  firstYearSavingsPaise: number;
}

export function projectOffer(
  draft: CompensationDraft,
  choice: TaxChoice,
  monthlyLivingPaise: number,
  relocationPaise: number,
): OfferProjection | Extract<NetResult, { ok: false }> {
  const livingError = moneyError(monthlyLivingPaise, "Monthly living cost");
  const moveError = moneyError(relocationPaise, "Relocation cost");
  const errors = [livingError, moveError].filter((item): item is string => Boolean(item));
  if (errors.length) return { ok: false, errors };
  const net = projectNet(draft, choice);
  if (!net.ok) return net;
  const annualLivingPaise = monthlyLivingPaise * 12;
  const recurringSavingsPaise = net.annualNetPaise - annualLivingPaise;
  return {
    ok: true,
    net,
    annualLivingPaise,
    relocationPaise,
    recurringSavingsPaise,
    firstYearSavingsPaise: recurringSavingsPaise - relocationPaise,
  };
}
