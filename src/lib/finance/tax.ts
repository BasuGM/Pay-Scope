import {
  CESS_RATE,
  DEFAULT_SLABS,
  OPT_OUT_SLABS,
  REBATE_DEFAULT_CAP,
  REBATE_DEFAULT_LIMIT,
  REBATE_OPT_OUT_CAP,
  REBATE_OPT_OUT_LIMIT,
  SURCHARGE_1CR,
  SURCHARGE_2CR,
  SURCHARGE_50L,
  SURCHARGE_5CR,
} from "@/lib/tax-rules/ty2026-27";

export interface TaxBand {
  fromPaise: number;
  toPaise: number;
  rateBps: number;
  taxPaise: number;
}

export interface TaxStep {
  label: string;
  amountPaise: number;
  detail: string;
}

export interface TaxComputation {
  totalIncomePaise: number;
  slabTaxPaise: number;
  rebatePaise: number;
  taxAfterRebatePaise: number;
  surchargePaise: number;
  marginalReliefPaise: number;
  cessPaise: number;
  totalTaxPaise: number;
  marginalRateBps: number;
  effectiveRateBps: number;
  bands: TaxBand[];
  steps: TaxStep[];
}

type Slab = { upto: number; rate: number };
type StatutoryRegime = "default" | "optOut";

function roundRupee(value: number): number {
  return Math.round(value);
}

function slabsFor(regime: StatutoryRegime): Slab[] {
  return (regime === "default" ? DEFAULT_SLABS : OPT_OUT_SLABS).map((slab) => ({
    upto: slab.upto,
    rate: slab.rate,
  }));
}

function marginalRate(income: number, slabs: Slab[]): number {
  const next = income + 1;
  for (const slab of slabs) {
    if (next <= slab.upto) return slab.rate;
  }
  return slabs[slabs.length - 1]?.rate ?? 0;
}

function slabTax(income: number, slabs: Slab[]): { tax: number; bands: { from: number; to: number; rate: number; tax: number }[] } {
  if (income <= 0) return { tax: 0, bands: [] };
  let cursor = 0;
  let raw = 0;
  const exact: { from: number; to: number; rate: number; tax: number }[] = [];
  for (const slab of slabs) {
    if (income <= cursor) break;
    const top = Math.min(income, slab.upto);
    const slice = top - cursor;
    const tax = slice * slab.rate;
    raw += tax;
    exact.push({ from: cursor, to: top, rate: slab.rate, tax });
    cursor = top;
    if (income <= slab.upto) break;
  }
  const rounded = roundRupee(raw);
  const bands = exact.map((band) => ({ ...band, tax: roundRupee(band.tax) }));
  const drift = rounded - bands.reduce((sum, band) => sum + band.tax, 0);
  if (bands.length) bands[bands.length - 1].tax += drift;
  return { tax: rounded, bands };
}

function rebate(regime: StatutoryRegime, income: number, tax: number): number {
  if (tax <= 0) return 0;
  if (regime === "default") {
    if (income <= REBATE_DEFAULT_LIMIT) return Math.min(tax, REBATE_DEFAULT_CAP);
    const excess = income - REBATE_DEFAULT_LIMIT;
    return tax > excess ? tax - excess : 0;
  }
  if (income <= REBATE_OPT_OUT_LIMIT) return Math.min(tax, REBATE_OPT_OUT_CAP);
  return 0;
}

function surchargeBand(regime: StatutoryRegime, income: number): { rate: number; threshold: number | null } {
  if (income <= SURCHARGE_50L) return { rate: 0, threshold: null };
  if (income <= SURCHARGE_1CR) return { rate: 0.1, threshold: SURCHARGE_50L };
  if (income <= SURCHARGE_2CR) return { rate: 0.15, threshold: SURCHARGE_1CR };
  if (regime === "optOut" && income > SURCHARGE_5CR) return { rate: 0.37, threshold: SURCHARGE_5CR };
  return { rate: 0.25, threshold: SURCHARGE_2CR };
}

interface BeforeCess {
  tax: number;
  surcharge: number;
  relief: number;
}

function taxAndSurcharge(regime: StatutoryRegime, income: number, slabs: Slab[]): BeforeCess {
  const base = slabTax(income, slabs).tax;
  const taxAfterRebate = base - rebate(regime, income, base);
  const band = surchargeBand(regime, income);
  if (!band.threshold || band.rate === 0) {
    return { tax: taxAfterRebate, surcharge: 0, relief: 0 };
  }
  const rawSurcharge = roundRupee(taxAfterRebate * band.rate);
  const atThreshold = taxAndSurcharge(regime, band.threshold, slabs);
  const cap = atThreshold.tax + atThreshold.surcharge + (income - band.threshold);
  const uncapped = taxAfterRebate + rawSurcharge;
  if (uncapped <= cap) return { tax: taxAfterRebate, surcharge: rawSurcharge, relief: 0 };
  const payable = cap;
  const relief = uncapped - payable;
  if (payable >= taxAfterRebate) {
    return { tax: taxAfterRebate, surcharge: payable - taxAfterRebate, relief };
  }
  return { tax: payable, surcharge: 0, relief };
}

/** Statutory tax on total income already reduced by the deductions that apply. */
export function computeTax(totalIncomePaise: number, regime: StatutoryRegime): TaxComputation {
  const income = Math.max(0, roundRupee(totalIncomePaise / 100));
  const slabs = slabsFor(regime);
  const calculated = slabTax(income, slabs);
  const rebateAmount = rebate(regime, income, calculated.tax);
  const afterRebate = calculated.tax - rebateAmount;
  const charged = taxAndSurcharge(regime, income, slabs);
  const cess = roundRupee((charged.tax + charged.surcharge) * CESS_RATE);
  const total = charged.tax + charged.surcharge + cess;
  const toPaise = (rupees: number) => rupees * 100;

  const steps: TaxStep[] = [
    {
      label: "Total income",
      amountPaise: toPaise(income),
      detail: "Rounded half-up to the nearest rupee before slabs. Nearest-₹10 rounding from the 1961 Act is not applied.",
    },
    {
      label: "Tax at slab rates",
      amountPaise: toPaise(calculated.tax),
      detail:
        regime === "default"
          ? "Section 202(1) rates. The marginal rate is the rate on the next rupee, which is not the same as the effective rate."
          : "Opt-out rates for a resident under 60, from the tax-year 2026–27 schedule. Senior-citizen slabs are not used.",
    },
    {
      label: "Rebate",
      amountPaise: toPaise(rebateAmount),
      detail:
        regime === "default"
          ? "Section 156(2): up to ₹60,000 when total income is within ₹12,00,000, then marginal relief above that. Section 156(1) is not stacked on top."
          : "Section 156(1): up to ₹12,500 when total income is within ₹5,00,000. This subsection has no marginal-relief clause.",
    },
    {
      label: "Surcharge after marginal relief",
      amountPaise: toPaise(charged.surcharge),
      detail:
        regime === "default"
          ? "10% above ₹50 lakh, 15% above ₹1 crore, and 25% above ₹2 crore. The 37% band does not apply under section 202."
          : "10%, 15%, 25%, and 37% above ₹50 lakh, ₹1 crore, ₹2 crore, and ₹5 crore. Relief keeps tax plus surcharge from rising faster than the income past each threshold.",
    },
    {
      label: "Health and Education Cess",
      amountPaise: toPaise(cess),
      detail: "4% of tax plus surcharge. The Finance Bill memorandum provides no marginal relief on cess.",
    },
  ];

  return {
    totalIncomePaise: toPaise(income),
    slabTaxPaise: toPaise(calculated.tax),
    rebatePaise: toPaise(rebateAmount),
    taxAfterRebatePaise: toPaise(afterRebate),
    surchargePaise: toPaise(charged.surcharge),
    marginalReliefPaise: toPaise(charged.relief),
    cessPaise: toPaise(cess),
    totalTaxPaise: toPaise(total),
    marginalRateBps: Math.round(marginalRate(income, slabs) * 10000),
    effectiveRateBps: income === 0 ? 0 : Math.round((total / income) * 10000),
    bands: calculated.bands.map((band) => ({
      fromPaise: toPaise(band.from),
      toPaise: toPaise(band.to),
      rateBps: Math.round(band.rate * 10000),
      taxPaise: toPaise(band.tax),
    })),
    steps,
  };
}
