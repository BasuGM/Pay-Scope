import { PF_WAGE_CEILING_ANNUAL } from "@/lib/tax-rules/ty2026-27";
import { moneyError } from "./money";

export interface CompensationDraft {
  entryMode: "preset" | "explicit";
  annualCtcPaise: number;
  basicPaise: number;
  hraPaise: number;
  otherCashPaise: number;
  variableBonusPaise: number;
  bonusPayoutPercent: number;
  employerPfPaise: number;
  gratuityPaise: number;
  otherNonCashPaise: number;
  employeePfPaise: number;
  professionalTaxPaise: number;
  otherPayrollPaise: number;
  taxablePerquisitesPaise: number;
  payrollCustom: boolean;
}

export interface CompensationSuccess {
  ok: true;
  basicPaise: number;
  hraPaise: number;
  otherCashPaise: number;
  variableBonusPaise: number;
  expectedVariablePaise: number;
  unpaidVariablePaise: number;
  employerPfPaise: number;
  gratuityPaise: number;
  otherNonCashPaise: number;
  employeePfPaise: number;
  professionalTaxPaise: number;
  otherPayrollPaise: number;
  taxablePerquisitesPaise: number;
  fixedGrossCashPaise: number;
  employerCostPaise: number;
  employeeDeductionsPaise: number;
  contractedCtcPaise: number;
  presetNotes: string[];
  employerCapWarning: string | null;
}

export interface CompensationFailure {
  ok: false;
  errors: string[];
}

export type CompensationResult = CompensationSuccess | CompensationFailure;

const AMOUNT_FIELDS = [
  ["annualCtcPaise", "Annual CTC"],
  ["basicPaise", "Basic pay"],
  ["hraPaise", "HRA"],
  ["otherCashPaise", "Other cash allowances"],
  ["variableBonusPaise", "Variable bonus"],
  ["employerPfPaise", "Employer PF"],
  ["gratuityPaise", "Gratuity"],
  ["otherNonCashPaise", "Other non-cash benefits"],
  ["employeePfPaise", "Employee PF"],
  ["professionalTaxPaise", "Professional tax"],
  ["otherPayrollPaise", "Other payroll deductions"],
  ["taxablePerquisitesPaise", "Taxable perquisites"],
] as const;

export function derivePreset(ctcPaise: number, variablePaise: number, otherNonCashPaise: number) {
  const basicPaise = Math.round((ctcPaise * 40) / 100);
  const hraPaise = Math.round((basicPaise * 50) / 100);
  const pfWage = Math.min(basicPaise, PF_WAGE_CEILING_ANNUAL);
  const employerPfPaise = Math.round((pfWage * 12) / 100);
  const gratuityPaise = Math.round((basicPaise * 481) / 10000);
  const otherCashPaise =
    ctcPaise - basicPaise - hraPaise - variablePaise - employerPfPaise - gratuityPaise - otherNonCashPaise;
  return { basicPaise, hraPaise, employerPfPaise, gratuityPaise, otherCashPaise };
}

export function explicitFromPreset(
  ctcPaise: number,
  variablePaise = 0,
  otherNonCashPaise = 0,
): Pick<
  CompensationDraft,
  | "basicPaise"
  | "hraPaise"
  | "otherCashPaise"
  | "variableBonusPaise"
  | "employerPfPaise"
  | "gratuityPaise"
  | "otherNonCashPaise"
  | "employeePfPaise"
> {
  const derived = derivePreset(ctcPaise, variablePaise, otherNonCashPaise);
  return {
    ...derived,
    variableBonusPaise: variablePaise,
    otherNonCashPaise,
    employeePfPaise: derived.employerPfPaise,
  };
}

export function resolveCompensation(draft: CompensationDraft): CompensationResult {
  const errors: string[] = [];
  for (const [key, label] of AMOUNT_FIELDS) {
    const message = moneyError(draft[key], label);
    if (message) errors.push(message);
  }
  if (!Number.isInteger(draft.bonusPayoutPercent) || draft.bonusPayoutPercent < 0 || draft.bonusPayoutPercent > 100) {
    errors.push("Bonus payout must be a whole percent from 0 to 100.");
  }
  if (errors.length) return { ok: false, errors };

  const presetNotes: string[] = [];
  let basicPaise = draft.basicPaise;
  let hraPaise = draft.hraPaise;
  let otherCashPaise = draft.otherCashPaise;
  let employerPfPaise = draft.employerPfPaise;
  let gratuityPaise = draft.gratuityPaise;
  let employeePfPaise = draft.employeePfPaise;

  if (draft.entryMode === "preset") {
    const derived = derivePreset(draft.annualCtcPaise, draft.variableBonusPaise, draft.otherNonCashPaise);
    if (derived.otherCashPaise < 0) {
      return {
        ok: false,
        errors: [
          "CTC is too small for this variable bonus, non-cash benefit, and the disclosed preset.",
        ],
      };
    }
    basicPaise = derived.basicPaise;
    hraPaise = derived.hraPaise;
    otherCashPaise = derived.otherCashPaise;
    employerPfPaise = derived.employerPfPaise;
    gratuityPaise = derived.gratuityPaise;
    if (!draft.payrollCustom) employeePfPaise = derived.employerPfPaise;
    presetNotes.push(
      "Basic pay is 40% of CTC.",
      "HRA is 50% of basic pay.",
      "Employer PF is 12% of basic pay, capped at the ₹15,000 monthly wage ceiling. This is a package preset, not a tax rule.",
      "Gratuity is 4.81% of basic pay (15/26), a costing convention for the employer provision. It is not treated as gratuity received.",
      "Other cash allowances are the CTC left after basic pay, HRA, the variable bonus, employer PF, gratuity, and other non-cash benefits.",
      draft.payrollCustom
        ? "Employee PF, professional tax, and other payroll deductions are your figures."
        : "Employee PF matches the employer PF preset. Professional tax stays at zero because there is no national rate.",
    );
  }

  const fixedGrossCashPaise = basicPaise + hraPaise + otherCashPaise;
  const expectedVariablePaise = Math.round((draft.variableBonusPaise * draft.bonusPayoutPercent) / 100);
  const unpaidVariablePaise = draft.variableBonusPaise - expectedVariablePaise;
  const employerCostPaise = employerPfPaise + gratuityPaise + draft.otherNonCashPaise;
  const contractedCtcPaise =
    draft.entryMode === "preset"
      ? draft.annualCtcPaise
      : fixedGrossCashPaise + draft.variableBonusPaise + employerCostPaise;
  const employeeDeductionsPaise = employeePfPaise + draft.professionalTaxPaise + draft.otherPayrollPaise;

  const employerCapWarning =
    employerPfPaise > 7_50_000 * 100
      ? "Employer PF is above ₹7,50,000. Section 17(1)(h) can tax the excess of employer PF, notified pension, and superannuation combined. This estimate does not add that perquisite."
      : null;

  return {
    ok: true,
    basicPaise,
    hraPaise,
    otherCashPaise,
    variableBonusPaise: draft.variableBonusPaise,
    expectedVariablePaise,
    unpaidVariablePaise,
    employerPfPaise,
    gratuityPaise,
    otherNonCashPaise: draft.otherNonCashPaise,
    employeePfPaise,
    professionalTaxPaise: draft.professionalTaxPaise,
    otherPayrollPaise: draft.otherPayrollPaise,
    taxablePerquisitesPaise: draft.taxablePerquisitesPaise,
    fixedGrossCashPaise,
    employerCostPaise,
    employeeDeductionsPaise,
    contractedCtcPaise,
    presetNotes,
    employerCapWarning,
  };
}
