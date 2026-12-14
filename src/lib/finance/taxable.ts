import {
  SECTION_123_CAP,
  STANDARD_DEDUCTION_DEFAULT,
  STANDARD_DEDUCTION_OPT_OUT,
} from "@/lib/tax-rules/ty2026-27";

export type TaxRegime = "default" | "optOut" | "manual";

export interface TaxChoice {
  regime: TaxRegime;
  manualAnnualTaxPaise: number;
  section123Paise: number;
  manualExemptionPaise: number;
}

export interface TaxableTrace {
  label: string;
  amountPaise: number;
  detail: string;
}

export interface TaxableIncome {
  grossSalaryPaise: number;
  totalIncomePaise: number;
  trace: TaxableTrace[];
}

function clampDeduction(requested: number, remaining: number): number {
  return Math.max(0, Math.min(requested, remaining));
}

/**
 * Builds salary-only total income.
 * Does not compute tax. Default regime (section 202) keeps the standard deduction
 * and drops professional tax, section 123, and user-entered exemptions.
 */
export function buildTaxableIncome(
  grossSalaryPaise: number,
  choice: TaxChoice,
  professionalTaxPaise = 0,
): TaxableIncome {
  const gross = Math.max(0, grossSalaryPaise);
  const trace: TaxableTrace[] = [
    {
      label: "Salary used for tax",
      amountPaise: gross,
      detail:
        "Expected cash pay plus taxable perquisites you entered. Employer PF, gratuity provisions, and other non-cash CTC costs are not included.",
    },
  ];

  if (choice.regime === "manual") {
    trace.push({
      label: "Manual tax",
      amountPaise: Math.max(0, choice.manualAnnualTaxPaise),
      detail: "The annual tax figure below is your estimate. Slab deductions are not applied to it.",
    });
    return { grossSalaryPaise: gross, totalIncomePaise: gross, trace };
  }

  let remaining = gross;

  if (choice.regime === "optOut") {
    const exemption = clampDeduction(choice.manualExemptionPaise, remaining);
    remaining -= exemption;
    trace.push({
      label: "Verified salary exemption",
      amountPaise: exemption,
      detail:
        "Opt-out only. You enter this amount. PayScope does not compute house-rent exemption. It cannot exceed the salary used above.",
    });
    const professionalTax = clampDeduction(professionalTaxPaise, remaining);
    remaining -= professionalTax;
    trace.push({
      label: "Tax on employment",
      amountPaise: professionalTax,
      detail: "Section 19, serial 1, opt-out only. There is no national default. Section 202(2) disallows it in the default regime.",
    });
  } else {
    trace.push({
      label: "Professional tax and exemptions",
      amountPaise: 0,
      detail:
        "Not applied. Section 202(2) computes default-regime income without section 19 serial 1 and without the Schedule III exemptions it lists.",
    });
  }

  const standardLimit = choice.regime === "optOut" ? STANDARD_DEDUCTION_OPT_OUT : STANDARD_DEDUCTION_DEFAULT;
  const standard = clampDeduction(standardLimit, remaining);
  remaining -= standard;
  trace.push({
    label: "Standard deduction",
    amountPaise: standard,
    detail:
      choice.regime === "optOut"
        ? "Section 19, serial 2(b): ₹50,000 or the remaining salary, whichever is less."
        : "Section 19, serial 2(a): ₹75,000 or the remaining salary, whichever is less, because tax is under section 202(1).",
  });

  if (choice.regime === "optOut") {
    const section123 = clampDeduction(Math.min(choice.section123Paise, SECTION_123_CAP), remaining);
    remaining -= section123;
    trace.push({
      label: "Section 123 deductions",
      amountPaise: section123,
      detail:
        "Capped at ₹1,50,000. Enter only amounts that qualify under section 123 and Schedule XV. Employee PF is not inserted automatically. This deduction is not available under section 202.",
    });
  } else {
    trace.push({
      label: "Section 123 deductions",
      amountPaise: 0,
      detail:
        "Not applied. Section 202(2) allows Chapter VIII only for sections 124(1), 124(2), 125(2), and 146. Employer pension contributions are not modeled.",
    });
  }

  return { grossSalaryPaise: gross, totalIncomePaise: remaining, trace };
}
