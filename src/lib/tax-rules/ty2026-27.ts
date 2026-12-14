/**
 * Tax year 2026–27 rules used by PayScope.
 * Income from 1 April 2026 to 31 March 2027 under the Income-tax Act, 2025.
 * This is not an assessment year under the Income-tax Act, 1961.
 * AY 2026–27 in the 1961 Act is the previous year's income.
 *
 * Reviewed 14 December 2026 from:
 * - Income-tax Act, 2025, as amended by the Finance Act, 2026:
 *   sections 19, 123, 124, 156, 202, and section 17(1)(h)
 *   https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf
 * - Memorandum explaining the Finance Bill, 2026 (rates, surcharge, cess for tax year 2026–27)
 *   https://www.incometaxindia.gov.in/documents/81799/11848482/memo-2026.pdf
 * - Threshold limits and resident-benefit pages on incometaxindia.gov.in, which state they
 *   reflect the Finance Act, 2026.
 *
 * Scope: ordinary resident individual under 60, salary income only.
 * A nearest-rupee half-up step is a product convention. No equivalent of the 1961 Act's
 * sections 288A/288B was identified in the 2025 Act text reviewed, so nearest-₹10 rounding
 * is not applied.
 */

export const TAX_YEAR_LABEL = "Tax year 2026–27";

export const SOURCES = [
  {
    title: "Income-tax Act, 2025, as amended by the Finance Act, 2026",
    href: "https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf",
    used: "Sections 19, 123, 124, 156, 202, and 17(1)(h).",
  },
  {
    title: "Memorandum explaining the Finance Bill, 2026",
    href: "https://www.incometaxindia.gov.in/documents/81799/11848482/memo-2026.pdf",
    used: "Opt-out slab rates, surcharge bands, and 4% Health and Education Cess for tax year 2026–27.",
  },
  {
    title: "Threshold limits under the Income-tax Act",
    href: "https://www.incometaxindia.gov.in/w/threshold-limits-under-income-tax-act",
    used: "Cross-check of standard deduction, rebate, and surcharge thresholds as amended by the Finance Act, 2026.",
  },
] as const;

export const RUPEE = 100;

export function rupees(amount: number): number {
  return amount * RUPEE;
}

/** Section 19 table, serial 2. Lesser of this amount or salary. */
export const STANDARD_DEDUCTION_DEFAULT = rupees(75_000);
export const STANDARD_DEDUCTION_OPT_OUT = rupees(50_000);

/** Section 123 cap. Eligibility of each payment is the user's assertion, not computed here. */
export const SECTION_123_CAP = rupees(1_50_000);

/** Section 17(1)(h): employer PF + notified pension + superannuation above this is a perquisite. */
export const EMPLOYER_CONTRIBUTION_CAP = rupees(7_50_000);

/** EPF wage ceiling used only as a disclosed CTC preset, not as a tax rule. */
export const PF_WAGE_CEILING_ANNUAL = rupees(1_80_000);

export const DEFAULT_SLABS = [
  { upto: 4_00_000, rate: 0 },
  { upto: 8_00_000, rate: 0.05 },
  { upto: 12_00_000, rate: 0.1 },
  { upto: 16_00_000, rate: 0.15 },
  { upto: 20_00_000, rate: 0.2 },
  { upto: 24_00_000, rate: 0.25 },
  { upto: Number.POSITIVE_INFINITY, rate: 0.3 },
] as const;

/** Part I-B rates for a resident individual under 60 who opts out of section 202. */
export const OPT_OUT_SLABS = [
  { upto: 2_50_000, rate: 0 },
  { upto: 5_00_000, rate: 0.05 },
  { upto: 10_00_000, rate: 0.2 },
  { upto: Number.POSITIVE_INFINITY, rate: 0.3 },
] as const;

export const CESS_RATE = 0.04;
export const REBATE_DEFAULT_LIMIT = 12_00_000;
export const REBATE_DEFAULT_CAP = 60_000;
export const REBATE_OPT_OUT_LIMIT = 5_00_000;
export const REBATE_OPT_OUT_CAP = 12_500;

export const SURCHARGE_50L = 50_00_000;
export const SURCHARGE_1CR = 1_00_00_000;
export const SURCHARGE_2CR = 2_00_00_000;
export const SURCHARGE_5CR = 5_00_00_000;
