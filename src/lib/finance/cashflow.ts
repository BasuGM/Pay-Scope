import { moneyError } from "./money";

export interface FlowCategory {
  id: string;
  name: string;
  kind: "spend" | "save";
  monthlyPaise: number;
}

export interface FlowLink {
  from: string;
  to: string;
  paise: number;
}

export interface CashflowSuccess {
  ok: true;
  incomePaise: number;
  spendingPaise: number;
  plannedSavingsPaise: number;
  unallocatedPaise: number;
  deficitPaise: number;
  savingsRateBps: number | null;
  links: FlowLink[];
}

export interface CashflowFailure {
  ok: false;
  errors: string[];
}

export function projectCashflow(incomePaise: number, categories: FlowCategory[]): CashflowSuccess | CashflowFailure {
  const errors: string[] = [];
  const incomeError = moneyError(Math.max(0, incomePaise), "Monthly income");
  if (incomePaise < 0 || !Number.isInteger(incomePaise)) errors.push("Monthly income cannot be negative.");
  if (incomeError && incomePaise > 100_00_00_000 * 100) errors.push(incomeError);
  for (const category of categories) {
    const message = moneyError(category.monthlyPaise, category.name || "Category");
    if (message) errors.push(message);
    if (!category.name.trim()) errors.push("Every category needs a name.");
  }
  if (errors.length) return { ok: false, errors };

  const spendingPaise = categories.filter((item) => item.kind === "spend").reduce((sum, item) => sum + item.monthlyPaise, 0);
  const plannedSavingsPaise = categories.filter((item) => item.kind === "save").reduce((sum, item) => sum + item.monthlyPaise, 0);
  const committed = spendingPaise + plannedSavingsPaise;
  const gap = incomePaise - committed;
  const unallocatedPaise = Math.max(0, gap);
  const deficitPaise = Math.max(0, -gap);

  let remaining = incomePaise;
  const links: FlowLink[] = [];
  for (const category of categories) {
    if (category.monthlyPaise <= 0) continue;
    const fromIncome = Math.min(remaining, category.monthlyPaise);
    const fromShortfall = category.monthlyPaise - fromIncome;
    if (fromIncome > 0) links.push({ from: "Income", to: category.name, paise: fromIncome });
    if (fromShortfall > 0) links.push({ from: "Shortfall", to: category.name, paise: fromShortfall });
    remaining -= fromIncome;
  }
  if (remaining > 0) links.push({ from: "Income", to: "Unallocated cash", paise: remaining });

  return {
    ok: true,
    incomePaise,
    spendingPaise,
    plannedSavingsPaise,
    unallocatedPaise,
    deficitPaise,
    savingsRateBps: incomePaise === 0 ? null : Math.round((plannedSavingsPaise / incomePaise) * 10000),
    links,
  };
}
