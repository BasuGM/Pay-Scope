import { z } from "zod";
import { explicitFromPreset, type CompensationDraft } from "@/lib/finance/compensation";
import type { CareerInput } from "@/lib/finance/career";
import type { FlowCategory } from "@/lib/finance/cashflow";
import type { TaxChoice } from "@/lib/finance/taxable";
import type { WealthInput } from "@/lib/finance/wealth";

const paise = z.number().int().nonnegative().max(100_00_00_000 * 100);
const rupees = (amount: number) => amount * 100;

const profileSchema = z.object({
  entryMode: z.enum(["preset", "explicit"]),
  annualCtcPaise: paise,
  basicPaise: paise,
  hraPaise: paise,
  otherCashPaise: paise,
  variableBonusPaise: paise,
  bonusPayoutPercent: z.number().int().min(0).max(100),
  employerPfPaise: paise,
  gratuityPaise: paise,
  otherNonCashPaise: paise,
  employeePfPaise: paise,
  professionalTaxPaise: paise,
  otherPayrollPaise: paise,
  taxablePerquisitesPaise: paise,
  payrollCustom: z.boolean(),
});

const taxSchema = z.object({
  regime: z.enum(["default", "optOut", "manual"]),
  manualAnnualTaxPaise: paise,
  section123Paise: paise,
  manualExemptionPaise: paise,
});

const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(40),
  kind: z.enum(["spend", "save"]),
  monthlyPaise: paise,
});

const offerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(40),
  draft: profileSchema,
  monthlyLivingPaise: paise,
  relocationPaise: paise,
});

const careerSchema = z.object({
  startingPaise: paise,
  annualIncrementBps: z.number().int().min(0).max(10000),
  switchIncrementBps: z.number().int().min(0).max(20000),
  switchEveryYears: z.number().int().min(0).max(30),
  inflationBps: z.number().int().min(0).max(2000),
  years: z.number().int().min(5).max(30),
  events: z.array(z.object({
    id: z.string().min(1),
    year: z.number().int().min(1).max(30),
    type: z.enum(["promotion", "break", "switch"]),
    incrementBps: z.number().int().min(0).max(20000).optional(),
    label: z.string().max(80),
  })).max(12),
});

const wealthSchema = z.object({
  savingsSource: z.enum(["linked", "custom"]),
  startingPaise: paise,
  monthlyPaise: paise,
  annualReturnBps: z.number().int().gt(-10000).max(10000),
  stepUpBps: z.number().int().min(-5000).max(10000),
  years: z.number().int().min(1).max(40),
  inflationBps: z.number().int().min(0).max(2000),
  altDeltaBps: z.number().int().min(-5000).max(5000),
});

export const appStateSchema = z.object({
  version: z.literal(1),
  origin: z.enum(["sample", "custom"]),
  theme: z.enum(["light", "dark", "system"]),
  period: z.enum(["monthly", "annual"]),
  profile: profileSchema,
  tax: taxSchema,
  expenses: z.array(categorySchema).max(24),
  incomeOverridePaise: paise.nullable(),
  offers: z.array(offerSchema).min(2).max(3),
  career: careerSchema,
  wealth: wealthSchema,
});

export type AppState = z.infer<typeof appStateSchema>;
export type OfferState = AppState["offers"][number];

function explicitProfile(ctc: number, variable = 0): CompensationDraft {
  return {
    entryMode: "explicit",
    annualCtcPaise: rupees(ctc),
    ...explicitFromPreset(rupees(ctc), rupees(variable)),
    bonusPayoutPercent: 100,
    professionalTaxPaise: 0,
    otherPayrollPaise: 0,
    taxablePerquisitesPaise: 0,
    payrollCustom: false,
  };
}

export function sampleState(): AppState {
  const expenses: FlowCategory[] = [
    { id: "housing", name: "Housing", kind: "spend", monthlyPaise: rupees(45_000) },
    { id: "food", name: "Food", kind: "spend", monthlyPaise: rupees(12_000) },
    { id: "transport", name: "Transport", kind: "spend", monthlyPaise: rupees(4_000) },
    { id: "utilities", name: "Utilities", kind: "spend", monthlyPaise: rupees(3_000) },
    { id: "subscriptions", name: "Subscriptions", kind: "spend", monthlyPaise: rupees(1_500) },
    { id: "insurance", name: "Insurance", kind: "spend", monthlyPaise: rupees(2_000) },
    { id: "debt", name: "Debt payments", kind: "spend", monthlyPaise: 0 },
    { id: "lifestyle", name: "Lifestyle", kind: "spend", monthlyPaise: rupees(8_000) },
    { id: "other", name: "Other spending", kind: "spend", monthlyPaise: rupees(3_000) },
    { id: "savings", name: "Investments and savings", kind: "save", monthlyPaise: rupees(25_000) },
  ];
  const career: CareerInput = {
    startingPaise: rupees(18_00_000),
    annualIncrementBps: 800,
    switchIncrementBps: 2000,
    switchEveryYears: 4,
    inflationBps: 600,
    years: 15,
    events: [{ id: "sample-promotion", year: 6, type: "promotion", incrementBps: 1500, label: "Sample promotion" }],
  };
  const wealth: WealthInput & { savingsSource: "linked" | "custom" } = {
    savingsSource: "linked",
    startingPaise: rupees(2_00_000),
    monthlyPaise: rupees(25_000),
    annualReturnBps: 1000,
    stepUpBps: 500,
    years: 20,
    inflationBps: 600,
    altDeltaBps: -200,
  };
  const tax: TaxChoice = {
    regime: "default",
    manualAnnualTaxPaise: 0,
    section123Paise: 0,
    manualExemptionPaise: 0,
  };
  return {
    version: 1,
    origin: "sample",
    theme: "system",
    period: "monthly",
    profile: {
      entryMode: "preset",
      annualCtcPaise: rupees(18_00_000),
      basicPaise: 0,
      hraPaise: 0,
      otherCashPaise: 0,
      variableBonusPaise: 0,
      bonusPayoutPercent: 100,
      employerPfPaise: 0,
      gratuityPaise: 0,
      otherNonCashPaise: 0,
      employeePfPaise: 0,
      professionalTaxPaise: 0,
      otherPayrollPaise: 0,
      taxablePerquisitesPaise: 0,
      payrollCustom: false,
    },
    tax,
    expenses,
    incomeOverridePaise: null,
    offers: [
      {
        id: "offer-a",
        name: "Current package",
        draft: explicitProfile(18_00_000),
        monthlyLivingPaise: rupees(78_500),
        relocationPaise: 0,
      },
      {
        id: "offer-b",
        name: "Larger city",
        draft: explicitProfile(24_00_000),
        monthlyLivingPaise: rupees(95_000),
        relocationPaise: rupees(1_50_000),
      },
    ],
    career,
    wealth,
  };
}

export function restoreState(raw: unknown): AppState {
  const sample = sampleState();
  if (!raw || typeof raw !== "object" || (raw as { version?: unknown }).version !== 1) return sample;
  const parsed = appStateSchema.safeParse(raw);
  return parsed.success ? parsed.data : sample;
}
