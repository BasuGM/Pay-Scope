"use client";

import Link from "next/link";
import { Eye, LockKeyhole, Scale } from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AllocationBar } from "@/components/finance/allocation-bar";
import { Button } from "@/components/ui/button";
import { formatCompactInr, formatInr, formatPercent } from "@/lib/format/inr";
import { projectCareer, stayScenario } from "@/lib/finance/career";
import { projectCashflow } from "@/lib/finance/cashflow";
import { projectOffer } from "@/lib/finance/compare";
import { projectNet } from "@/lib/finance/net";
import { computeTax } from "@/lib/finance/tax";
import { buildTaxableIncome } from "@/lib/finance/taxable";
import { projectWealth } from "@/lib/finance/wealth";
import { usePayScope } from "@/store/use-payscope";
import { SalaryExplorer } from "@/features/salary/salary-explorer";

function Crosses() {
  return (
    <>
      <span className="cross cross-left" aria-hidden="true" />
      <span className="cross cross-right" aria-hidden="true" />
    </>
  );
}

export function HomePage() {
  const profile = usePayScope((state) => state.profile);
  const tax = usePayScope((state) => state.tax);
  const offers = usePayScope((state) => state.offers);
  const expenses = usePayScope((state) => state.expenses);
  const career = usePayScope((state) => state.career);
  const wealth = usePayScope((state) => state.wealth);
  const incomeOverride = usePayScope((state) => state.incomeOverridePaise);
  const result = projectNet(profile, tax);
  const gross = result.ok ? result.grossSalaryPaise : 0;
  const professionalTax = result.ok ? result.compensation.professionalTaxPaise : 0;
  const defaultTax = computeTax(buildTaxableIncome(gross, { ...tax, regime: "default" }, professionalTax).totalIncomePaise, "default");
  const optOutTax = computeTax(buildTaxableIncome(gross, { ...tax, regime: "optOut" }, professionalTax).totalIncomePaise, "optOut");
  const compared = offers.map((offer) => projectOffer(offer.draft, tax, offer.monthlyLivingPaise, offer.relocationPaise));
  const flow = projectCashflow(incomeOverride ?? (result.ok ? Math.max(0, result.regularMonthlyPaise) : 0), expenses);
  const stay = projectCareer(stayScenario(career));
  const switched = projectCareer(career);
  const savings = wealth.savingsSource === "linked" && flow.ok ? flow.plannedSavingsPaise : wealth.monthlyPaise;
  const fortune = projectWealth({ ...wealth, monthlyPaise: savings });

  return (
    <>
      <div className="page-frame">
        <SiteHeader home />
        <section className="hero">
          <p className="eyebrow">Compensation, clearly</p>
          <h1 className="display">Your salary is more than a number.</h1>
          <p className="lede">Understand what you earn, where it goes and what it could become.</p>
          <div className="hero-actions">
            <Button href="/salary">Open Salary Explorer</Button>
            <Button href="/learn" variant="secondary">How the numbers work</Button>
          </div>
          <div style={{ marginTop: 36 }}>
            <SalaryExplorer embedded />
          </div>
        </section>
        <section className="trust" aria-label="What this site does">
          <Crosses />
          <article><LockKeyhole size={18} aria-hidden="true" /><div><strong>Calculated here</strong><p className="quiet">Nothing you type is sent to a server.</p></div></article>
          <article><Eye size={18} aria-hidden="true" /><div><strong>No account</strong><p className="quiet">The sample profile is enough to start. Clear it when you want.</p></div></article>
          <article><Scale size={18} aria-hidden="true" /><div><strong>Assumptions stay visible</strong><p className="quiet">Tax year 2026–27, for a resident salaried person under 60.</p></div></article>
        </section>
        <section className="m-section">
          <Crosses />
          <div className="split">
            <div>
              <p className="eyebrow">Salary Explorer</p>
              <h2 className="display feature-title">CTC, cash, and what reaches you.</h2>
              <p className="lede">Employer PF and gratuity stay on the cost side. Unpaid bonus stays unpaid. Take-home does not pretend the bonus arrives every month.</p>
              <div className="hero-actions"><Button href="/salary" variant="secondary">Open the full breakdown</Button></div>
            </div>
            {result.ok ? (
              <div className="stage"><div className="stage-card">
                <div className="stat-grid">
                  <div className="stat"><span className="quiet">Contracted CTC</span><b className="num">{formatInr(result.compensation.contractedCtcPaise)}</b></div>
                  <div className="stat"><span className="quiet">Fixed cash</span><b className="num">{formatInr(result.compensation.fixedGrossCashPaise)}</b></div>
                  <div className="stat"><span className="quiet">Employer costs</span><b className="num">{formatInr(result.compensation.employerCostPaise)}</b></div>
                </div>
                <div style={{ marginTop: 18 }}><AllocationBar parts={result.allocation} /></div>
              </div></div>
            ) : null}
          </div>
        </section>
        <section className="m-section">
          <Crosses />
          <div className="pair">
            <div className="stage"><div className="stage-card">
              <p className="eyebrow">Tax Studio</p>
              <h2 className="display" style={{ fontSize: 32, margin: "8px 0 16px" }}>Two regimes, one salary.</h2>
              <div className="columns two">
                <TaxColumn title="Default" tax={defaultTax.totalTaxPaise} effective={defaultTax.effectiveRateBps} marginal={defaultTax.marginalRateBps} />
                <TaxColumn title="Opt out" tax={optOutTax.totalTaxPaise} effective={optOutTax.effectiveRateBps} marginal={optOutTax.marginalRateBps} />
              </div>
              <p className="quiet">Difference {formatInr(Math.abs(defaultTax.totalTaxPaise - optOutTax.totalTaxPaise))}. A marginal rate is the next rupee, not the share of income you pay.</p>
              <Button href="/tax" variant="secondary">Compare the slabs</Button>
            </div></div>
            <div>
              <p className="eyebrow">Offer Compare</p>
              <h2 className="display" style={{ fontSize: 32, marginTop: 8 }}>Same tax rules. Different lives.</h2>
              <div className="preset-list" style={{ marginTop: 18 }}>
                {offers.map((offer, index) => {
                  const projection = compared[index];
                  return (
                    <div key={offer.id}>
                      <span>{offer.name}<br /><span className="quiet">Fixed cash {projection?.ok ? formatInr(projection.net.compensation.fixedGrossCashPaise) : "—"}</span></span>
                      <b className="num">{projection?.ok ? formatInr(projection.recurringSavingsPaise) : "—"}<br /><span className="quiet">recurring savings</span></b>
                    </div>
                  );
                })}
              </div>
              <div className="hero-actions"><Button href="/compare" variant="ghost">Compare offers</Button></div>
            </div>
          </div>
        </section>
        <section className="m-section">
          <Crosses />
          <div className="pair flow-career">
            <div>
              <p className="eyebrow">Money Flow</p>
              <h2 className="display feature-title">Income, then what is spoken for.</h2>
              {flow.ok ? (
                <>
                  <div className="stat-grid" style={{ margin: "18px 0" }}>
                    <div className="stat"><span className="quiet">Monthly income</span><b className="num">{formatInr(flow.incomePaise)}</b></div>
                    <div className="stat"><span className="quiet">Planned savings</span><b className="num">{formatInr(flow.plannedSavingsPaise)}</b></div>
                    <div className="stat"><span className="quiet">{flow.deficitPaise ? "Deficit" : "Left over"}</span><b className="num">{formatInr(flow.deficitPaise || flow.unallocatedPaise)}</b></div>
                  </div>
                  <AllocationBar parts={[
                    { label: "Spending", paise: flow.spendingPaise },
                    { label: "Savings", paise: flow.plannedSavingsPaise },
                    { label: flow.deficitPaise ? "Shortfall" : "Unallocated", paise: flow.deficitPaise || flow.unallocatedPaise },
                  ].filter((part) => part.paise > 0)} />
                </>
              ) : null}
              <div className="hero-actions"><Button href="/cashflow" variant="secondary">Edit the flow</Button></div>
            </div>
            <div>
              <p className="eyebrow">Career Simulator</p>
              <h2 className="display" style={{ fontSize: 32 }}>Stay, or move.</h2>
              {stay.ok && switched.ok ? (
                <Timeline
                  stay={stay.years.map((year) => year.earnedPaise)}
                  moving={switched.years.map((year) => year.earnedPaise)}
                />
              ) : null}
              <p className="quiet">Gross compensation, not after tax. A promotion replaces that year’s increment. The sample includes one promotion in year 6.</p>
              <Button href="/career" variant="ghost">Open the timeline</Button>
            </div>
          </div>
        </section>
        <section className="band-dark">
          <p className="eyebrow">Wealth Projection</p>
          <h2 className="display feature-title">What the surplus could compound into.</h2>
          {fortune.ok ? (
            <div className="split" style={{ marginTop: 24 }}>
              <div>
                <p className="metric-label">Nominal corpus</p>
                <p className="metric-value num">{formatCompactInr(fortune.baseline.corpusPaise)}</p>
                <p className="quiet">After {wealth.years} years at {formatPercent(wealth.annualReturnBps, 0)}, contributions at month end. In today’s prices, about {formatCompactInr(fortune.baseline.realCorpusPaise)}. Taxes and fees are not included. This is not a forecast.</p>
                <div className="hero-actions"><Button href="/wealth" variant="on-dark">Project it</Button></div>
              </div>
              <AllocationBar parts={[
                { label: "Contributed", paise: Math.max(0, fortune.baseline.principalPaise) },
                { label: fortune.baseline.gainPaise >= 0 ? "Gain" : "Loss", paise: Math.abs(fortune.baseline.gainPaise) },
              ]} />
            </div>
          ) : null}
        </section>
        <section className="m-section">
          <Crosses />
          <p className="eyebrow">Learn</p>
          <h2 className="display feature-title">The words the tools are using.</h2>
          <div className="pair" style={{ marginTop: 22 }}>
            <Link href="/learn">CTC, gross cash, and net</Link>
            <Link href="/learn">Progressive tax and effective rate</Link>
            <Link href="/learn">Nominal and real wealth</Link>
          </div>
        </section>
      </div>
      <SiteFooter />
    </>
  );
}

function TaxColumn({ title, tax, effective, marginal }: { title: string; tax: number; effective: number; marginal: number }) {
  return (
    <div>
      <p className="metric-label">{title}</p>
      <p className="num" style={{ fontSize: 28, margin: "6px 0" }}>{formatInr(tax)}</p>
      <p className="quiet">Effective {formatPercent(effective, 1)} · Marginal {formatPercent(marginal, 0)}</p>
    </div>
  );
}

function Timeline({ stay, moving }: { stay: number[]; moving: number[] }) {
  const width = 360;
  const height = 140;
  const max = Math.max(...stay, ...moving, 1);
  const path = (values: number[]) => values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const y = height - 12 - (value / max) * (height - 24);
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Stay and switch compensation over the sample career" style={{ width: "100%", height: "auto" }}>
      <path d={path(stay)} fill="none" stroke="currentColor" strokeWidth="2" />
      <path d={path(moving)} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 4" />
    </svg>
  );
}
