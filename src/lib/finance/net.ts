import { divRound, moneyError } from "./money";
import { resolveCompensation, type CompensationDraft, type CompensationSuccess } from "./compensation";
import { buildTaxableIncome, type TaxChoice, type TaxableTrace } from "./taxable";
import { computeTax, type TaxComputation, type TaxStep } from "./tax";

export interface AllocationPart {
  label: string;
  paise: number;
}

export interface NetSuccess {
  ok: true;
  compensation: CompensationSuccess;
  grossSalaryPaise: number;
  taxableTrace: TaxableTrace[];
  tax: TaxComputation | null;
  taxPaise: number;
  manualTax: boolean;
  unfundedPaise: number;
  annualNetPaise: number;
  regularMonthlyPaise: number;
  averageMonthlyPaise: number;
  netToCtcBps: number | null;
  allocation: AllocationPart[];
  employerCapWarning: string | null;
}

export interface NetFailure {
  ok: false;
  errors: string[];
}

export type NetResult = NetSuccess | NetFailure;

export function projectNet(draft: CompensationDraft, choice: TaxChoice): NetResult {
  if (choice.regime === "manual") {
    const invalid = moneyError(choice.manualAnnualTaxPaise, "Manual annual tax");
    if (invalid) return { ok: false, errors: [invalid] };
  }
  const compensation = resolveCompensation(draft);
  if (!compensation.ok) return compensation;

  const grossSalaryPaise =
    compensation.fixedGrossCashPaise + compensation.expectedVariablePaise + compensation.taxablePerquisitesPaise;
  const taxable = buildTaxableIncome(grossSalaryPaise, choice, compensation.professionalTaxPaise);

  let tax: TaxComputation | null = null;
  let taxPaise = 0;
  if (choice.regime === "manual") {
    taxPaise = choice.manualAnnualTaxPaise;
  } else {
    tax = computeTax(taxable.totalIncomePaise, choice.regime);
    taxPaise = tax.totalTaxPaise;
  }
  const manualTax = choice.regime === "manual";

  const expectedCash = compensation.fixedGrossCashPaise + compensation.expectedVariablePaise;
  const annualNetPaise = expectedCash - taxPaise - compensation.employeeDeductionsPaise;
  const regularAnnual = compensation.fixedGrossCashPaise - taxPaise - compensation.employeeDeductionsPaise;
  const unfundedPaise = Math.max(0, taxPaise + compensation.employeeDeductionsPaise - expectedCash);

  return {
    ok: true,
    compensation,
    grossSalaryPaise,
    taxableTrace: taxable.trace,
    tax,
    taxPaise,
    manualTax,
    unfundedPaise,
    annualNetPaise,
    regularMonthlyPaise: divRound(regularAnnual, 12),
    averageMonthlyPaise: divRound(annualNetPaise, 12),
    netToCtcBps:
      compensation.contractedCtcPaise === 0
        ? null
        : Math.round((annualNetPaise / compensation.contractedCtcPaise) * 10000),
    allocation: allocateCtc(compensation, taxPaise),
    employerCapWarning: compensation.employerCapWarning,
  };
}

function allocateCtc(compensation: CompensationSuccess, taxPaise: number): AllocationPart[] {
  const expected = compensation.fixedGrossCashPaise + compensation.expectedVariablePaise;
  const fundedTax = Math.min(taxPaise, expected);
  const fundedDeductions = Math.min(compensation.employeeDeductionsPaise, expected - fundedTax);
  const net = expected - fundedTax - fundedDeductions;
  return [
    { label: "Net cash", paise: net },
    { label: "Tax", paise: fundedTax },
    { label: "Payroll deductions", paise: fundedDeductions },
    { label: "Unpaid variable", paise: compensation.unpaidVariablePaise },
    { label: "Employer costs", paise: compensation.employerCostPaise },
  ].filter((part) => part.paise > 0);
}

export interface SalaryLink {
  from: string;
  to: string;
  paise: number;
}

export function salaryLinks(result: NetSuccess): SalaryLink[] {
  const pay = result.compensation;
  const links: SalaryLink[] = [];
  const add = (from: string, to: string, paise: number) => {
    if (paise > 0) links.push({ from, to, paise });
  };
  add("CTC", "Fixed cash", pay.fixedGrossCashPaise);
  add("CTC", "Variable pay", pay.variableBonusPaise);
  add("CTC", "Employer costs", pay.employerCostPaise);
  add("Variable pay", "Expected variable", pay.expectedVariablePaise);
  add("Variable pay", "Unpaid variable", pay.unpaidVariablePaise);
  add("Fixed cash", "Expected cash", pay.fixedGrossCashPaise);
  add("Expected variable", "Expected cash", pay.expectedVariablePaise);
  const expected = pay.fixedGrossCashPaise + pay.expectedVariablePaise;
  const fundedTax = Math.min(result.taxPaise, expected);
  const fundedDeductions = Math.min(pay.employeeDeductionsPaise, Math.max(0, expected - fundedTax));
  add("Expected cash", "Income tax", fundedTax);
  add("Expected cash", "Payroll deductions", fundedDeductions);
  add("Expected cash", "Net cash", expected - fundedTax - fundedDeductions);
  return links;
}

export function taxStepsFor(result: NetSuccess): TaxStep[] {
  if (result.manualTax || !result.tax) {
    return [
      {
        label: "Manual annual tax",
        amountPaise: result.taxPaise,
        detail: "You entered this estimate. It is not a slab calculation and it is not employer TDS.",
      },
    ];
  }
  return result.tax.steps;
}
