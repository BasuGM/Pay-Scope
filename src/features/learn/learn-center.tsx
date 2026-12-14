import Link from "next/link";
import { formatInr, formatPercent } from "@/lib/format/inr";
import { projectCareer } from "@/lib/finance/career";
import { resolveCompensation, type CompensationDraft } from "@/lib/finance/compensation";
import { projectNet } from "@/lib/finance/net";
import { computeTax } from "@/lib/finance/tax";
import { buildTaxableIncome } from "@/lib/finance/taxable";
import { projectWealth } from "@/lib/finance/wealth";
import { SOURCES, TAX_YEAR_LABEL } from "@/lib/tax-rules/ty2026-27";

const rupees = (amount: number) => amount * 100;

const example: CompensationDraft = {
  entryMode: "explicit",
  annualCtcPaise: rupees(12_00_000),
  basicPaise: rupees(12_00_000),
  hraPaise: 0,
  otherCashPaise: 0,
  variableBonusPaise: rupees(1_20_000),
  bonusPayoutPercent: 50,
  employerPfPaise: 0,
  gratuityPaise: 0,
  otherNonCashPaise: 0,
  employeePfPaise: 0,
  professionalTaxPaise: 0,
  otherPayrollPaise: 0,
  taxablePerquisitesPaise: 0,
  payrollCustom: true,
};

export function LearnCenter() {
  const pay = projectNet(example, { regime: "default", manualAnnualTaxPaise: 0, section123Paise: 0, manualExemptionPaise: 0 });
  const compensation = resolveCompensation(example);
  const taxable = buildTaxableIncome(pay.ok ? pay.grossSalaryPaise : 0, { regime: "default", manualAnnualTaxPaise: 0, section123Paise: 0, manualExemptionPaise: 0 }, 0);
  const tax = computeTax(taxable.totalIncomePaise, "default");
  const career = projectCareer({
    startingPaise: rupees(10_00_000),
    annualIncrementBps: 1000,
    switchIncrementBps: 0,
    switchEveryYears: 0,
    inflationBps: 0,
    years: 5,
    events: [],
  });
  const wealth = projectWealth({
    startingPaise: 0,
    monthlyPaise: rupees(10_000),
    annualReturnBps: 0,
    stepUpBps: 0,
    years: 1,
    inflationBps: 600,
    altDeltaBps: 0,
  });

  return (
    <article className="learn">
      <p className="eyebrow">{TAX_YEAR_LABEL}</p>
      <h1 className="display">How the numbers are made</h1>
      <p className="lede">Short explanations for the tools. The examples below are calculated by the same engine, not typed in as finished answers.</p>

      <section>
        <h2 className="display">CTC, gross cash, and net</h2>
        <p>CTC is the employer’s annual cost. Gross cash is the part that can be paid to you. Net cash is what remains after tax and payroll deductions.</p>
        {compensation.ok && pay.ok ? (
          <p>In the example, CTC is {formatInr(compensation.contractedCtcPaise)}, fixed cash is {formatInr(compensation.fixedGrossCashPaise)}, and expected variable pay is {formatInr(compensation.expectedVariablePaise)} because only half of the bonus is expected. Regular monthly take-home is {formatInr(pay.regularMonthlyPaise)}. The annual average, which includes that expected bonus, is {formatInr(pay.averageMonthlyPaise)}.</p>
        ) : null}
        <p><Link href="/salary">Open Salary Explorer</Link></p>
      </section>
      <section>
        <h2 className="display">Tax year and assessment year</h2>
        <p>PayScope uses tax year 2026–27 under the Income-tax Act, 2025: income from 1 April 2026 to 31 March 2027. Assessment year 2026–27 in the older 1961 Act is the previous year’s income. The labels are not interchangeable.</p>
        <p><Link href="/tax">Open Tax Studio</Link></p>
      </section>
      <section>
        <h2 className="display">Progressive tax and the effective rate</h2>
        <p>Each slice of income is taxed at its own rate. The marginal rate is the rate on the next rupee. The effective rate is total tax divided by total income. They are different numbers.</p>
        <p>On this example the total income is {formatInr(tax.totalIncomePaise)} and the tax bill is {formatInr(tax.totalTaxPaise)}. The top slice sits in the {formatPercent(tax.marginalRateBps, 0)} slab. Section 156(2) rebates that slab tax while total income stays within ₹12,00,000, so the effective rate is {formatPercent(tax.effectiveRateBps, 1)}.</p>
      </section>
      <section>
        <h2 className="display">PF, gratuity, and variable pay</h2>
        <p>The CTC preset treats employer PF as 12% of basic pay up to the ₹15,000 monthly wage ceiling, and gratuity as a 4.81% provision. Those are package conventions. They are not added to taxable salary here. Employee PF reduces take-home and is not automatically claimed as a section 123 deduction. Unpaid variable pay stays out of expected cash.</p>
      </section>
      <section>
        <h2 className="display">Savings rate</h2>
        <p>Planned savings divided by monthly income. Money left over is unallocated cash, not a second copy of the savings. If spending exceeds income, the gap is a deficit rather than a negative savings rate.</p>
        <p><Link href="/cashflow">Open Money Flow</Link></p>
      </section>
      <section>
        <h2 className="display">Career compounding</h2>
        <p>Raises compound on the rate. A promotion or switch replaces that year’s ordinary increment. A break sets that year’s earned pay to zero without erasing the rate.</p>
        {career.ok ? <p>Starting at {formatInr(rupees(10_00_000))} with a 10% increment and no break, year 5’s rate is {formatInr(career.finalRatePaise)}.</p> : null}
        <p><Link href="/career">Open Career Simulator</Link></p>
      </section>
      <section>
        <h2 className="display">Nominal and real wealth</h2>
        <p>Nominal corpus is the future rupee balance. Real corpus divides it by inflation. With a zero return, the balance is only what you contributed. Contributions are added at the end of each month.</p>
        {wealth.ok ? <p>₹10,000 a month for one year at a 0% return ends at {formatInr(wealth.baseline.corpusPaise)}. At 6% inflation that is {formatInr(wealth.baseline.realCorpusPaise)} in today’s prices.</p> : null}
        <p><Link href="/wealth">Open Wealth Projection</Link></p>
      </section>
      <section>
        <h2 className="display">Sources</h2>
        <ul>
          {SOURCES.map((source) => (
            <li key={source.href}><a href={source.href}>{source.title}</a><div className="quiet">{source.used}</div></li>
          ))}
        </ul>
        <p className="quiet">Scope is an ordinary resident individual under 60 with salary income. Results are estimates. They are not filing advice, employer TDS, or an investment recommendation.</p>
      </section>
    </article>
  );
}
