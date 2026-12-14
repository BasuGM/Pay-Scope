import { moneyError } from "./money";

export interface CareerEvent {
  id: string;
  year: number;
  type: "promotion" | "break" | "switch";
  incrementBps?: number;
  label: string;
}

export interface CareerInput {
  startingPaise: number;
  annualIncrementBps: number;
  switchIncrementBps: number;
  switchEveryYears: number;
  inflationBps: number;
  years: number;
  events: CareerEvent[];
}

export interface CareerYear {
  year: number;
  ratePaise: number;
  earnedPaise: number;
  realEarnedPaise: number;
  note: string;
}

export interface CareerProjection {
  ok: true;
  years: CareerYear[];
  totalEarnedPaise: number;
  totalRealEarnedPaise: number;
  finalRatePaise: number;
  finalRealRatePaise: number;
}

export interface CareerFailure {
  ok: false;
  errors: string[];
}

function applyBps(amount: number, bps: number): number {
  return Math.round((amount * (10000 + bps)) / 10000);
}

function realValue(nominal: number, inflationBps: number, year: number): number {
  const factor = (1 + inflationBps / 10000) ** (year - 1);
  return Math.round(nominal / factor);
}

export function projectCareer(input: CareerInput): CareerProjection | CareerFailure {
  const errors: string[] = [];
  const startError = moneyError(input.startingPaise, "Starting compensation");
  if (startError) errors.push(startError);
  if (!Number.isInteger(input.years) || input.years < 5 || input.years > 30) {
    errors.push("Duration must be a whole number of years from 5 to 30.");
  }
  for (const [value, label, min, max] of [
    [input.annualIncrementBps, "Annual increment", 0, 10000],
    [input.switchIncrementBps, "Switch increment", 0, 20000],
    [input.inflationBps, "Inflation", 0, 2000],
    [input.switchEveryYears, "Switch frequency", 0, 30],
  ] as const) {
    if (!Number.isInteger(value) || value < min || value > max) errors.push(`${label} is outside the supported range.`);
  }
  if (errors.length) return { ok: false, errors };

  let rate = input.startingPaise;
  const rows: CareerYear[] = [];
  for (let year = 1; year <= input.years; year += 1) {
    const events = input.events.filter((event) => event.year === year);
    const onBreak = events.some((event) => event.type === "break");
    const promotion = events.find((event) => event.type === "promotion");
    const explicitSwitch = events.find((event) => event.type === "switch");
    const periodic =
      !promotion &&
      !explicitSwitch &&
      input.switchEveryYears > 0 &&
      year > 1 &&
      (year - 1) % input.switchEveryYears === 0;
    const notes: string[] = [];

    if (year > 1) {
      if (promotion) {
        rate = applyBps(rate, promotion.incrementBps ?? 0);
        notes.push("Promotion replaces this year's regular increment.");
        if (explicitSwitch || periodic) notes.push("A switch in the same year is not also applied.");
      } else if (explicitSwitch) {
        rate = applyBps(rate, explicitSwitch.incrementBps ?? input.switchIncrementBps);
        notes.push("Job switch replaces this year's regular increment.");
      } else if (periodic) {
        rate = applyBps(rate, input.switchIncrementBps);
        notes.push("Scheduled switch replaces this year's regular increment.");
      } else if (input.annualIncrementBps !== 0) {
        rate = applyBps(rate, input.annualIncrementBps);
        notes.push("Regular increment.");
      }
    } else {
      notes.push("Starting rate.");
    }

    if (onBreak) notes.push("Career break: no pay this year. The underlying rate still updates.");
    const earned = onBreak ? 0 : rate;
    rows.push({
      year,
      ratePaise: rate,
      earnedPaise: earned,
      realEarnedPaise: realValue(earned, input.inflationBps, year),
      note: notes.join(" "),
    });
  }

  const last = rows[rows.length - 1];
  return {
    ok: true,
    years: rows,
    totalEarnedPaise: rows.reduce((sum, row) => sum + row.earnedPaise, 0),
    totalRealEarnedPaise: rows.reduce((sum, row) => sum + row.realEarnedPaise, 0),
    finalRatePaise: last?.ratePaise ?? input.startingPaise,
    finalRealRatePaise: last ? realValue(last.ratePaise, input.inflationBps, last.year) : input.startingPaise,
  };
}

export function stayScenario(input: CareerInput): CareerInput {
  return {
    ...input,
    switchEveryYears: 0,
    events: input.events.filter((event) => event.type !== "switch"),
  };
}
