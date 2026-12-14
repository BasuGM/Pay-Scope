"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MoneyField } from "@/components/ui/fields";
import { Segmented } from "@/components/ui/segmented";
import { formatInr, formatPercent } from "@/lib/format/inr";
import { projectNet } from "@/lib/finance/net";
import { computeTax, type TaxComputation } from "@/lib/finance/tax";
import { buildTaxableIncome, type TaxChoice } from "@/lib/finance/taxable";
import { SOURCES, TAX_YEAR_LABEL } from "@/lib/tax-rules/ty2026-27";
import { usePayScope } from "@/store/use-payscope";

export function TaxStudio() {
  const profile = usePayScope((state) => state.profile);
  const tax = usePayScope((state) => state.tax);
  const patchTax = usePayScope((state) => state.patchTax);
  const [override, setOverride] = useState<TaxChoice | null>(null);
  const draft = override ?? tax;
  const dirty = override !== null;

  const net = projectNet(profile, { ...draft, regime: tax.regime });
  const gross = net.ok ? net.grossSalaryPaise : 0;
  const professionalTax = net.ok ? net.compensation.professionalTaxPaise : 0;
  const fallback = computeTax(buildTaxableIncome(gross, { ...draft, regime: "default" }, professionalTax).totalIncomePaise, "default");
  const opted = computeTax(buildTaxableIncome(gross, { ...draft, regime: "optOut" }, professionalTax).totalIncomePaise, "optOut");
  const lower = fallback.totalTaxPaise === opted.totalTaxPaise
    ? "The two tax bills match for this salary."
    : `${fallback.totalTaxPaise < opted.totalTaxPaise ? "Default" : "Opt-out"} tax is lower by ${formatInr(Math.abs(fallback.totalTaxPaise - opted.totalTaxPaise))}.`;

  function edit(patch: Partial<TaxChoice>) {
    setOverride({ ...draft, ...patch });
  }

  function applyDraft() {
    patchTax({ section123Paise: draft.section123Paise, manualExemptionPaise: draft.manualExemptionPaise });
    setOverride(null);
  }

  return (
    <div>
      <div className="tool-head">
        <div>
          <p className="eyebrow">{TAX_YEAR_LABEL} · resident, salaried, under 60</p>
          <h1 className="display">Tax Studio</h1>
        </div>
        <Button variant="secondary" onClick={applyDraft}>Apply to profile</Button>
      </div>
      <p className="lede" style={{ marginTop: 0 }}>Estimates, not a return and not your employer’s TDS. Special-rate income, business income, and age-based slabs are outside this tool.</p>
      <div className="group">
        <Segmented
          label="Profile regime"
          value={tax.regime}
          onChange={(regime) => patchTax({ regime })}
          options={[{ value: "default", label: "Profile uses default" }, { value: "optOut", label: "Profile opts out" }, { value: "manual", label: "Profile uses manual tax" }]}
        />
        <div className="field-row two">
          <MoneyField label="Section 123 deductions" valuePaise={draft.section123Paise} onChange={(section123Paise) => edit({ section123Paise })} hint="Opt-out only. Capped at ₹1,50,000. You confirm the payments qualify." />
          <MoneyField label="Verified salary exemption" valuePaise={draft.manualExemptionPaise} onChange={(manualExemptionPaise) => edit({ manualExemptionPaise })} hint="Opt-out only. House rent is not calculated here." />
        </div>
        {tax.regime === "manual" ? (
          <MoneyField label="Manual annual tax on the profile" valuePaise={tax.manualAnnualTaxPaise} onChange={(manualAnnualTaxPaise) => patchTax({ manualAnnualTaxPaise })} hint="This replaces the slab engine for take-home until you switch back." />
        ) : null}
        {dirty ? <p className="callout">These deduction edits are not on the shared profile until you apply them.</p> : null}
      </div>
      <p className="quiet">Salary used: {formatInr(gross)}. {lower}</p>
      <div className="columns two" style={{ marginTop: 18 }}>
        <RegimeColumn title="Default regime" active={tax.regime === "default"} tax={fallback} />
        <RegimeColumn title="Opt out" active={tax.regime === "optOut"} tax={opted} />
      </div>
      <details className="disclosure" open>
        <summary>Calculation trace</summary>
        {net.ok ? (
          <table className="data-table">
            <tbody>
              {net.taxableTrace.map((step) => (
                <tr key={step.label}><td>{step.label}<div className="quiet">{step.detail}</div></td><td className="num">{formatInr(step.amountPaise)}</td></tr>
              ))}
            </tbody>
          </table>
        ) : <p className="field-error">{net.errors.join(" ")}</p>}
      </details>
      <details className="disclosure">
        <summary>Sources and scope</summary>
        <ul>
          {SOURCES.map((source) => (
            <li key={source.href}><a href={source.href}>{source.title}</a><div className="quiet">{source.used} Reviewed 14 December 2026.</div></li>
          ))}
        </ul>
        <p className="quiet">Employer pension contributions under section 124 are not modeled. Rounding to the nearest rupee is a product convention; nearest-₹10 rounding was not found in the 2025 Act text reviewed.</p>
      </details>
    </div>
  );
}

function RegimeColumn({ title, active, tax }: { title: string; active: boolean; tax: TaxComputation }) {
  const maxTax = Math.max(...tax.bands.map((band) => band.taxPaise), 1);
  return (
    <article className="stage-card">
      <p className="metric-label">{title}{active ? " · on your profile" : ""}</p>
      <p className="metric-value num" style={{ fontSize: 36 }}>{formatInr(tax.totalTaxPaise)}</p>
      <div className="stat-grid">
        <div className="stat"><span className="quiet">Effective</span><b className="num">{formatPercent(tax.effectiveRateBps, 1)}</b></div>
        <div className="stat"><span className="quiet">Marginal</span><b className="num">{formatPercent(tax.marginalRateBps, 0)}</b></div>
        <div className="stat"><span className="quiet">Cess</span><b className="num">{formatInr(tax.cessPaise)}</b></div>
      </div>
      <p className="quiet">The marginal rate is the rate on the next rupee. It is not the share of income paid in tax.</p>
      <div className="bar-chart" style={{ marginTop: 12 }}>
        {tax.bands.filter((band) => band.taxPaise > 0).map((band) => (
          <div className="bar-line" key={`${band.fromPaise}-${band.rateBps}`}>
            <span>{formatPercent(band.rateBps, 0)}</span>
            <div className="bar-track"><span style={{ width: `${(band.taxPaise / maxTax) * 100}%` }} /></div>
            <span className="num">{formatInr(band.taxPaise)}</span>
          </div>
        ))}
      </div>
    </article>
  );
}
