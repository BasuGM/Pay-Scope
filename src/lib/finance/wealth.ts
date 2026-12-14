import { moneyError } from "./money";

export interface WealthInput {
  startingPaise: number;
  monthlyPaise: number;
  annualReturnBps: number;
  stepUpBps: number;
  years: number;
  inflationBps: number;
  altDeltaBps: number;
}

export interface WealthPoint {
  year: number;
  corpusPaise: number;
  principalPaise: number;
  gainPaise: number;
}

export interface WealthPath {
  corpusPaise: number;
  principalPaise: number;
  gainPaise: number;
  realCorpusPaise: number;
  points: WealthPoint[];
}

export interface WealthProjection {
  ok: true;
  baseline: WealthPath;
  alternative: WealthPath | null;
  monthlyRate: number;
}

export interface WealthFailure {
  ok: false;
  errors: string[];
}

function grow(input: WealthInput, annualReturnBps: number): WealthPath {
  const annual = annualReturnBps / 10000;
  const monthlyRate = annual === 0 ? 0 : (1 + annual) ** (1 / 12) - 1;
  let corpus = input.startingPaise;
  let contribution = input.monthlyPaise;
  let contributed = input.startingPaise;
  const points: WealthPoint[] = [
    { year: 0, corpusPaise: corpus, principalPaise: contributed, gainPaise: corpus - contributed },
  ];

  for (let month = 1; month <= input.years * 12; month += 1) {
    const next = corpus * (1 + monthlyRate) + contribution;
    corpus = Math.max(0, Math.round(next));
    contributed += contribution;
    if (month % 12 === 0) {
      points.push({
        year: month / 12,
        corpusPaise: corpus,
        principalPaise: contributed,
        gainPaise: corpus - contributed,
      });
      contribution = Math.max(0, Math.round(contribution * (1 + input.stepUpBps / 10000)));
    }
  }

  const inflation = (1 + input.inflationBps / 10000) ** input.years;
  return {
    corpusPaise: corpus,
    principalPaise: contributed,
    gainPaise: corpus - contributed,
    realCorpusPaise: Math.round(corpus / inflation),
    points,
  };
}

export function projectWealth(input: WealthInput): WealthProjection | WealthFailure {
  const errors: string[] = [];
  const startError = moneyError(input.startingPaise, "Starting corpus");
  const monthlyError = moneyError(input.monthlyPaise, "Monthly contribution");
  if (startError) errors.push(startError);
  if (monthlyError) errors.push(monthlyError);
  if (!Number.isInteger(input.years) || input.years < 1 || input.years > 40) {
    errors.push("Duration must be a whole number of years from 1 to 40.");
  }
  if (!Number.isInteger(input.annualReturnBps) || input.annualReturnBps <= -10000 || input.annualReturnBps > 10000) {
    errors.push("Annual return must be greater than −100% and at most 100%.");
  }
  if (!Number.isInteger(input.stepUpBps) || input.stepUpBps < -5000 || input.stepUpBps > 10000) {
    errors.push("Contribution step-up must be from −50% to 100%.");
  }
  if (!Number.isInteger(input.inflationBps) || input.inflationBps < 0 || input.inflationBps > 2000) {
    errors.push("Inflation must be from 0% to 20%.");
  }
  if (errors.length) return { ok: false, errors };

  const alternativeBps = input.annualReturnBps + input.altDeltaBps;
  const alternative =
    alternativeBps > -10000 && alternativeBps <= 10000 ? grow(input, alternativeBps) : null;
  return {
    ok: true,
    baseline: grow(input, input.annualReturnBps),
    alternative,
    monthlyRate: input.annualReturnBps === 0 ? 0 : (1 + input.annualReturnBps / 10000) ** (1 / 12) - 1,
  };
}

/** Closed form for end-of-month contributions, no step-up, no intermediate rounding. */
export function closedFormCorpus(start: number, monthly: number, annualReturn: number, months: number): number {
  if (annualReturn === 0) return start + monthly * months;
  const rate = (1 + annualReturn) ** (1 / 12) - 1;
  return start * (1 + rate) ** months + (monthly * ((1 + rate) ** months - 1)) / rate;
}
