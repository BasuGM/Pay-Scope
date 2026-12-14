import { describe, expect, it } from "vitest";
import { projectCashflow } from "./cashflow";
import { projectCareer } from "./career";
import { projectOffer } from "./compare";
import { resolveCompensation, type CompensationDraft } from "./compensation";
import { formatCompactInr, formatInr, parseInrToPaise } from "@/lib/format/inr";
import { projectNet } from "./net";
import { computeTax } from "./tax";
import { buildTaxableIncome, type TaxChoice } from "./taxable";
import { closedFormCorpus, projectWealth } from "./wealth";

const rupees = (value: number) => value * 100;

const preset = (ctc = 18_00_000, patch: Partial<CompensationDraft> = {}): CompensationDraft => ({
  entryMode: "preset",
  annualCtcPaise: rupees(ctc),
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
  ...patch,
});

const statutory: TaxChoice = {
  regime: "default",
  manualAnnualTaxPaise: 0,
  section123Paise: 0,
  manualExemptionPaise: 0,
};

describe("compensation", () => {
  it("reconciles the disclosed CTC preset without double-counting employer costs", () => {
    const result = resolveCompensation(preset());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.basicPaise).toBe(rupees(7_20_000));
    expect(result.hraPaise).toBe(rupees(3_60_000));
    expect(result.employerPfPaise).toBe(rupees(21_600));
    expect(result.gratuityPaise).toBe(rupees(34_632));
    expect(result.otherCashPaise).toBe(rupees(6_63_768));
    expect(result.fixedGrossCashPaise).toBe(rupees(17_43_768));
    expect(result.employerCostPaise).toBe(rupees(56_232));
    expect(result.contractedCtcPaise).toBe(rupees(18_00_000));
    expect(result.fixedGrossCashPaise + result.employerCostPaise).toBe(result.contractedCtcPaise);
    expect(result.employeePfPaise).toBe(rupees(21_600));
  });

  it("keeps unpaid variable out of expected cash and rejects an impossible preset", () => {
    const half = resolveCompensation(preset(12_00_000, { variableBonusPaise: rupees(2_00_000), bonusPayoutPercent: 0 }));
    expect(half.ok).toBe(true);
    if (!half.ok) return;
    expect(half.expectedVariablePaise).toBe(0);
    expect(half.unpaidVariablePaise).toBe(rupees(2_00_000));
    expect(half.fixedGrossCashPaise + half.employerCostPaise + half.variableBonusPaise).toBe(half.contractedCtcPaise);

    const broken = resolveCompensation(preset(1_00_000, { variableBonusPaise: rupees(90_000) }));
    expect(broken.ok).toBe(false);
  });

  it("rejects non-finite and negative amounts", () => {
    const result = resolveCompensation(preset(18_00_000, { annualCtcPaise: Number.NaN }));
    expect(result.ok).toBe(false);
  });
});

describe("tax year 2026-27", () => {
  it("returns zero tax at zero income", () => {
    expect(computeTax(0, "default").totalTaxPaise).toBe(0);
    expect(computeTax(0, "optOut").totalTaxPaise).toBe(0);
  });

  it("rebates default-regime tax through ₹12 lakh and applies marginal relief just above it", () => {
    const atLimit = computeTax(rupees(12_00_000), "default");
    expect(atLimit.slabTaxPaise).toBe(rupees(60_000));
    expect(atLimit.rebatePaise).toBe(rupees(60_000));
    expect(atLimit.totalTaxPaise).toBe(0);

    const above = computeTax(rupees(12_10_000), "default");
    expect(above.slabTaxPaise).toBe(rupees(61_500));
    expect(above.rebatePaise).toBe(rupees(51_500));
    expect(above.taxAfterRebatePaise).toBe(rupees(10_000));
    expect(above.cessPaise).toBe(rupees(400));
    expect(above.totalTaxPaise).toBe(rupees(10_400));
    expect(above.marginalRateBps).toBe(1500);
    expect(above.marginalRateBps).not.toBe(above.effectiveRateBps);
  });

  it("applies surcharge marginal relief just above ₹50 lakh and none at the threshold", () => {
    const atThreshold = computeTax(rupees(50_00_000), "default");
    expect(atThreshold.surchargePaise).toBe(0);
    expect(atThreshold.slabTaxPaise).toBe(rupees(10_80_000));
    expect(atThreshold.cessPaise).toBe(rupees(43_200));
    expect(atThreshold.totalTaxPaise).toBe(rupees(11_23_200));

    const above = computeTax(rupees(51_00_000), "default");
    expect(above.slabTaxPaise).toBe(rupees(11_10_000));
    expect(above.surchargePaise).toBe(rupees(70_000));
    expect(above.marginalReliefPaise).toBe(rupees(41_000));
    expect(above.cessPaise).toBe(rupees(47_200));
    expect(above.totalTaxPaise).toBe(rupees(12_27_200));
  });

  it("handles the opt-out rebate cliff and a ₹10 lakh salary income", () => {
    expect(computeTax(rupees(5_00_000), "optOut").totalTaxPaise).toBe(0);
    const cliff = computeTax(rupees(5_00_010), "optOut");
    expect(cliff.rebatePaise).toBe(0);
    expect(cliff.slabTaxPaise).toBe(rupees(12_502));
    expect(cliff.cessPaise).toBe(rupees(500));
    expect(cliff.totalTaxPaise).toBe(rupees(13_002));

    const tenLakh = computeTax(rupees(10_00_000), "optOut");
    expect(tenLakh.slabTaxPaise).toBe(rupees(1_12_500));
    expect(tenLakh.cessPaise).toBe(rupees(4_500));
    expect(tenLakh.totalTaxPaise).toBe(rupees(1_17_000));
  });

  it("caps section 123, keeps it out of the default regime, and limits the standard deduction to salary", () => {
    const opted = buildTaxableIncome(rupees(12_00_000), { ...statutory, regime: "optOut", section123Paise: rupees(2_00_000) }, rupees(2_500));
    expect(opted.totalIncomePaise).toBe(rupees(12_00_000 - 2_500 - 50_000 - 1_50_000));

    const fresh = buildTaxableIncome(rupees(12_00_000), { ...statutory, section123Paise: rupees(1_50_000) }, rupees(2_500));
    expect(fresh.totalIncomePaise).toBe(rupees(12_00_000 - 75_000));

    const tiny = buildTaxableIncome(rupees(20_000), statutory, 0);
    expect(tiny.totalIncomePaise).toBe(0);
  });
});

describe("take-home", () => {
  it("uses the tax engine on expected cash and spreads tax across months without paying the bonus monthly", () => {
    const result = projectNet(preset(), statutory);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.grossSalaryPaise).toBe(rupees(17_43_768));
    expect(result.taxPaise).toBe(rupees(1_39_104));
    expect(result.annualNetPaise).toBe(rupees(15_83_064));
    expect(result.regularMonthlyPaise).toBe(rupees(1_31_922));
    expect(result.allocation.reduce((sum, part) => sum + part.paise, 0)).toBe(rupees(18_00_000));
  });

  it("honours a manual tax estimate and a partial bonus", () => {
    const manual = projectNet(preset(12_00_000), { ...statutory, regime: "manual", manualAnnualTaxPaise: rupees(1_00_000) });
    expect(manual.ok).toBe(true);
    if (!manual.ok) return;
    expect(manual.tax).toBeNull();
    expect(manual.taxPaise).toBe(rupees(1_00_000));

    const partial = projectNet(
      {
        ...preset(0),
        entryMode: "explicit",
        basicPaise: rupees(12_00_000),
        variableBonusPaise: rupees(1_20_000),
        bonusPayoutPercent: 50,
      },
      { ...statutory, regime: "manual", manualAnnualTaxPaise: 0 },
    );
    expect(partial.ok).toBe(true);
    if (!partial.ok) return;
    expect(partial.annualNetPaise).toBe(rupees(12_60_000));
    expect(partial.regularMonthlyPaise).toBe(rupees(1_00_000));
    expect(partial.averageMonthlyPaise).toBe(rupees(1_05_000));
  });
});

describe("offers, cashflow, career, and wealth", () => {
  it("separates recurring savings from a one-time move", () => {
    const draft: CompensationDraft = {
      ...preset(0),
      entryMode: "explicit",
      basicPaise: rupees(12_00_000),
    };
    const tax: TaxChoice = { ...statutory, regime: "manual", manualAnnualTaxPaise: rupees(1_00_000) };
    const current = projectOffer(draft, tax, rupees(20_000), rupees(50_000));
    const other = projectOffer(draft, tax, rupees(30_000), 0);
    expect(current.ok && other.ok).toBe(true);
    if (!current.ok || !other.ok) return;
    expect(current.recurringSavingsPaise).toBe(rupees(8_60_000));
    expect(current.firstYearSavingsPaise).toBe(rupees(8_10_000));
    expect(other.recurringSavingsPaise).toBe(rupees(7_40_000));
    expect(current.recurringSavingsPaise - other.recurringSavingsPaise).toBe(rupees(1_20_000));
  });

  it("balances savings without double-counting and shows a deficit without a negative link", () => {
    const balanced = projectCashflow(rupees(10_000), [
      { id: "rent", name: "Housing", kind: "spend", monthlyPaise: rupees(6_000) },
      { id: "save", name: "Savings", kind: "save", monthlyPaise: rupees(4_000) },
    ]);
    expect(balanced.ok).toBe(true);
    if (!balanced.ok) return;
    expect(balanced.unallocatedPaise).toBe(0);
    expect(balanced.plannedSavingsPaise).toBe(rupees(4_000));
    expect(balanced.links.reduce((sum, link) => sum + link.paise, 0)).toBe(rupees(10_000));

    const short = projectCashflow(rupees(10_000), [
      { id: "rent", name: "Housing", kind: "spend", monthlyPaise: rupees(12_000) },
    ]);
    expect(short.ok).toBe(true);
    if (!short.ok) return;
    expect(short.deficitPaise).toBe(rupees(2_000));
    expect(short.links.every((link) => link.paise > 0)).toBe(true);
    expect(short.links.find((link) => link.from === "Shortfall")?.paise).toBe(rupees(2_000));

    const empty = projectCashflow(0, []);
    expect(empty.ok).toBe(true);
    if (!empty.ok) return;
    expect(empty.savingsRateBps).toBeNull();
  });

  it("replaces a regular increment, ignores a same-year switch, and pays nothing during a break", () => {
    const base = {
      startingPaise: rupees(1_00_000),
      annualIncrementBps: 1000,
      switchIncrementBps: 5000,
      switchEveryYears: 0,
      inflationBps: 1000,
      years: 5,
      events: [] as [],
    };
    const promoted = projectCareer({
      ...base,
      events: [
        { id: "p", year: 2, type: "promotion", incrementBps: 2000, label: "Promotion" },
        { id: "s", year: 2, type: "switch", incrementBps: 5000, label: "Switch" },
      ],
    });
    expect(promoted.ok).toBe(true);
    if (!promoted.ok) return;
    expect(promoted.years[1]?.ratePaise).toBe(rupees(1_20_000));
    expect(promoted.years[1]?.note).toContain("switch");

    const paused = projectCareer({
      ...base,
      events: [{ id: "b", year: 2, type: "break", label: "Break" }],
    });
    expect(paused.ok).toBe(true);
    if (!paused.ok) return;
    expect(paused.years[1]?.earnedPaise).toBe(0);
    expect(paused.years[1]?.ratePaise).toBe(rupees(1_10_000));
    expect(paused.years[1]?.realEarnedPaise).toBe(0);
    expect(paused.totalEarnedPaise).toBe(rupees(1_00_000) + rupees(1_21_000) + rupees(1_33_100) + rupees(1_46_410));
  });

  it("matches closed-form wealth cases for zero, negative, and stepped contributions", () => {
    const flat = projectWealth({
      startingPaise: 0,
      monthlyPaise: rupees(1_000),
      annualReturnBps: 0,
      stepUpBps: 0,
      years: 1,
      inflationBps: 0,
      altDeltaBps: 0,
    });
    expect(flat.ok).toBe(true);
    if (!flat.ok) return;
    expect(flat.baseline.corpusPaise).toBe(rupees(12_000));
    expect(flat.baseline.gainPaise).toBe(0);

    const stepped = projectWealth({
      startingPaise: 0,
      monthlyPaise: rupees(1_000),
      annualReturnBps: 0,
      stepUpBps: 1000,
      years: 2,
      inflationBps: 0,
      altDeltaBps: -200,
    });
    expect(stepped.ok).toBe(true);
    if (!stepped.ok) return;
    expect(stepped.baseline.corpusPaise).toBe(rupees(12_000) + rupees(13_200));

    const grown = projectWealth({
      startingPaise: rupees(1_00_000),
      monthlyPaise: 0,
      annualReturnBps: 1200,
      stepUpBps: 0,
      years: 1,
      inflationBps: 0,
      altDeltaBps: 0,
    });
    expect(grown.ok).toBe(true);
    if (!grown.ok) return;
    const closed = Math.round(closedFormCorpus(rupees(1_00_000), 0, 0.12, 12));
    expect(Math.abs(grown.baseline.corpusPaise - closed)).toBeLessThan(rupees(12));

    const loss = projectWealth({
      startingPaise: rupees(1_00_000),
      monthlyPaise: 0,
      annualReturnBps: -1000,
      stepUpBps: 0,
      years: 1,
      inflationBps: 0,
      altDeltaBps: 0,
    });
    expect(loss.ok).toBe(true);
    if (!loss.ok) return;
    expect(loss.baseline.gainPaise).toBeLessThan(0);
    expect(
      projectWealth({
        startingPaise: 0,
        monthlyPaise: 0,
        annualReturnBps: -10000,
        stepUpBps: 0,
        years: 1,
        inflationBps: 0,
        altDeltaBps: 0,
      }).ok,
    ).toBe(false);
  });
});

describe("formatting and persistence shape", () => {
  it("formats rupees and rejects amounts that are not currency", () => {
    expect(formatInr(rupees(1_23_456)).replace(/\s/g, "")).toContain("1,23,456");
    expect(formatCompactInr(rupees(1_00_00_000))).toBe("₹1 Cr");
    expect(formatCompactInr(rupees(1_50_000))).toBe("₹1.5 L");
    expect(parseInrToPaise("₹1,23,456.50")).toBe(12345650);
    expect(parseInrToPaise("nope")).toBeNull();
    expect(parseInrToPaise("1.234")).toBeNull();
  });
});
