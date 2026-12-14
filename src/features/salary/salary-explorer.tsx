"use client";

import { AllocationBar } from "@/components/finance/allocation-bar";
import { FlowChart } from "@/components/finance/flow-chart";
import { MoneyField, PercentField } from "@/components/ui/fields";
import { Segmented } from "@/components/ui/segmented";
import { Button } from "@/components/ui/button";
import { formatInr, formatPercent } from "@/lib/format/inr";
import { projectNet, salaryLinks, taxStepsFor } from "@/lib/finance/net";
import { TAX_YEAR_LABEL } from "@/lib/tax-rules/ty2026-27";
import { clearStoredProfile, usePayScope } from "@/store/use-payscope";

export function SalaryExplorer({ embedded = false }: { embedded?: boolean }) {
  const profile = usePayScope((state) => state.profile);
  const tax = usePayScope((state) => state.tax);
  const origin = usePayScope((state) => state.origin);
  const patchProfile = usePayScope((state) => state.patchProfile);
  const setEntryMode = usePayScope((state) => state.setEntryMode);
  const patchTax = usePayScope((state) => state.patchTax);
  const resetAll = usePayScope((state) => state.resetAll);
  const result = projectNet(profile, tax);

  if (embedded) {
    return (
      <div className="stage">
        <div className="stage-card hero-layout">
          {result.ok ? <SalaryReadout result={result} /> : <p className="field-error">{result.errors[0]}</p>}
          <SalaryControls compact />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="tool-head">
        <div>
          <p className="eyebrow">{origin === "sample" ? "Sample profile" : "Your profile"} · {TAX_YEAR_LABEL}</p>
          <h1 className="display">Salary Explorer</h1>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={resetAll}>Reset to sample</Button>
          <Button variant="ghost" onClick={clearStoredProfile}>Clear local data</Button>
        </div>
      </div>
      {!result.ok ? <p className="callout warning">{result.errors.join(" ")}</p> : null}
      <div className="salary-grid">
        <div>
          <section className="group">
            <h2>Compensation</h2>
            <Segmented
              label="Entry mode"
              value={profile.entryMode}
              onChange={setEntryMode}
              options={[{ value: "preset", label: "CTC preset" }, { value: "explicit", label: "Explicit components" }]}
            />
            {profile.entryMode === "preset" ? (
              <div className="field-row two">
                <MoneyField label="Annual CTC" valuePaise={profile.annualCtcPaise} onChange={(annualCtcPaise) => patchProfile({ annualCtcPaise })} hint="Authoritative in preset mode." />
                <MoneyField label="Variable bonus" valuePaise={profile.variableBonusPaise} onChange={(variableBonusPaise) => patchProfile({ variableBonusPaise })} hint="Potential cash. It stays inside CTC." />
                <PercentField label="Expected payout" value={profile.bonusPayoutPercent} onChange={(bonusPayoutPercent) => patchProfile({ bonusPayoutPercent })} hint="Share of the bonus you expect to receive." />
                <MoneyField label="Other non-cash benefits" valuePaise={profile.otherNonCashPaise} onChange={(otherNonCashPaise) => patchProfile({ otherNonCashPaise })} hint="Insurance and similar employer costs." />
              </div>
            ) : (
              <div className="field-row two">
                <MoneyField label="Basic pay" valuePaise={profile.basicPaise} onChange={(basicPaise) => patchProfile({ basicPaise })} />
                <MoneyField label="HRA" valuePaise={profile.hraPaise} onChange={(hraPaise) => patchProfile({ hraPaise })} />
                <MoneyField label="Other cash allowances" valuePaise={profile.otherCashPaise} onChange={(otherCashPaise) => patchProfile({ otherCashPaise })} />
                <MoneyField label="Variable bonus" valuePaise={profile.variableBonusPaise} onChange={(variableBonusPaise) => patchProfile({ variableBonusPaise })} />
                <PercentField label="Expected payout" value={profile.bonusPayoutPercent} onChange={(bonusPayoutPercent) => patchProfile({ bonusPayoutPercent })} />
                <MoneyField label="Employer PF" valuePaise={profile.employerPfPaise} onChange={(employerPfPaise) => patchProfile({ employerPfPaise })} />
                <MoneyField label="Gratuity provision" valuePaise={profile.gratuityPaise} onChange={(gratuityPaise) => patchProfile({ gratuityPaise })} />
                <MoneyField label="Other non-cash benefits" valuePaise={profile.otherNonCashPaise} onChange={(otherNonCashPaise) => patchProfile({ otherNonCashPaise })} />
              </div>
            )}
            {result.ok && profile.entryMode === "preset" ? (
              <div className="preset-list">
                <div><span>Basic pay</span><b className="num">{formatInr(result.compensation.basicPaise)}</b></div>
                <div><span>HRA</span><b className="num">{formatInr(result.compensation.hraPaise)}</b></div>
                <div><span>Other cash</span><b className="num">{formatInr(result.compensation.otherCashPaise)}</b></div>
                <div><span>Employer PF</span><b className="num">{formatInr(result.compensation.employerPfPaise)}</b></div>
                <div><span>Gratuity provision</span><b className="num">{formatInr(result.compensation.gratuityPaise)}</b></div>
              </div>
            ) : null}
            {result.ok ? <ul className="quiet">{result.compensation.presetNotes.map((note) => <li key={note}>{note}</li>)}</ul> : null}
          </section>
          <details className="disclosure" open>
            <summary>Payroll deductions and tax treatment</summary>
            <div className="field-row two" style={{ marginTop: 12 }}>
              <MoneyField label="Employee PF" valuePaise={result.ok ? result.compensation.employeePfPaise : profile.employeePfPaise} onChange={(employeePfPaise) => patchProfile({ employeePfPaise })} hint="Reduces cash. It is not claimed as a section 123 deduction unless you enter one in Tax Studio." />
              <MoneyField label="Professional tax" valuePaise={profile.professionalTaxPaise} onChange={(professionalTaxPaise) => patchProfile({ professionalTaxPaise })} hint="No national default. Deductible from salary only if you opt out." />
              <MoneyField label="Other payroll deductions" valuePaise={profile.otherPayrollPaise} onChange={(otherPayrollPaise) => patchProfile({ otherPayrollPaise })} />
              <MoneyField label="Taxable perquisites" valuePaise={profile.taxablePerquisitesPaise} onChange={(taxablePerquisitesPaise) => patchProfile({ taxablePerquisitesPaise })} hint="Added to salary for tax. Leave at zero if you do not want them included." />
            </div>
            <div style={{ marginTop: 14 }}>
              <Segmented
                label="Tax treatment"
                value={tax.regime}
                onChange={(regime) => patchTax({ regime })}
                options={[{ value: "default", label: "Default regime" }, { value: "optOut", label: "Opt out" }, { value: "manual", label: "Manual tax" }]}
              />
            </div>
            {tax.regime === "manual" ? (
              <div style={{ marginTop: 12 }}>
                <MoneyField label="Manual annual tax" valuePaise={tax.manualAnnualTaxPaise} onChange={(manualAnnualTaxPaise) => patchTax({ manualAnnualTaxPaise })} hint="Replaces the slab calculation. Labelled as your estimate." />
              </div>
            ) : null}
            {result.ok && result.employerCapWarning ? <p className="callout warning">{result.employerCapWarning}</p> : null}
            {result.ok && result.unfundedPaise > 0 ? <p className="callout warning">Tax and payroll deductions exceed expected cash by {formatInr(result.unfundedPaise)}. The flow chart does not draw that shortfall as a negative link.</p> : null}
          </details>
          {result.ok ? (
            <>
              <h2 style={{ marginTop: 28 }}>Where CTC goes</h2>
              <FlowChart links={salaryLinks(result)} label="Compensation flow from CTC to net cash" />
              <details className="disclosure" open>
                <summary>Same figures as a table</summary>
                <table className="data-table">
                  <thead><tr><th>Flow</th><th>Amount</th></tr></thead>
                  <tbody>
                    {salaryLinks(result).map((link) => (
                      <tr key={`${link.from}-${link.to}`}><td>{link.from} to {link.to}</td><td className="num">{formatInr(link.paise)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </details>
              <details className="disclosure">
                <summary>Calculation trace</summary>
                <table className="data-table">
                  <tbody>
                    {result.taxableTrace.map((step) => (
                      <tr key={step.label}><td>{step.label}<div className="quiet">{step.detail}</div></td><td className="num">{formatInr(step.amountPaise)}</td></tr>
                    ))}
                    {taxStepsFor(result).map((step) => (
                      <tr key={step.label}><td>{step.label}<div className="quiet">{step.detail}</div></td><td className="num">{formatInr(step.amountPaise)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          ) : null}
        </div>
        {result.ok ? (
          <aside className="inspector" aria-label="Results">
            <SalaryReadout result={result} />
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function SalaryControls({ compact }: { compact?: boolean }) {
  const profile = usePayScope((state) => state.profile);
  const tax = usePayScope((state) => state.tax);
  const patchProfile = usePayScope((state) => state.patchProfile);
  const patchTax = usePayScope((state) => state.patchTax);
  return (
    <div className="hero-inputs">
      {compact ? <p className="eyebrow">{TAX_YEAR_LABEL}</p> : null}
      <div className="field-row">
        <MoneyField label="Annual CTC" valuePaise={profile.annualCtcPaise} onChange={(annualCtcPaise) => patchProfile({ annualCtcPaise, entryMode: "preset" })} />
        <MoneyField label="Variable bonus" valuePaise={profile.variableBonusPaise} onChange={(variableBonusPaise) => patchProfile({ variableBonusPaise })} />
        <PercentField label="Expected payout" value={profile.bonusPayoutPercent} onChange={(bonusPayoutPercent) => patchProfile({ bonusPayoutPercent })} />
        <Segmented
          label="Regime"
          value={tax.regime}
          onChange={(regime) => patchTax({ regime })}
          options={[{ value: "default", label: "Default" }, { value: "optOut", label: "Opt out" }, { value: "manual", label: "Manual" }]}
        />
      </div>
    </div>
  );
}

function SalaryReadout({ result }: { result: Extract<ReturnType<typeof projectNet>, { ok: true }> }) {
  return (
    <div className="hero-results">
      <p className="metric-label">Regular monthly take-home</p>
      <p className="metric-value num">{formatInr(result.regularMonthlyPaise)}</p>
      <p className="metric-note">Annual tax is spread over 12 months. Variable pay is excluded. This is not employer TDS.</p>
      <div className="stat-grid" style={{ marginTop: 18 }}>
        <div className="stat"><span className="quiet">Expected annual net</span><b className="num">{formatInr(result.annualNetPaise)}</b></div>
        <div className="stat"><span className="quiet">Annual tax</span><b className="num">{formatInr(result.taxPaise)}</b></div>
        <div className="stat"><span className="quiet">Net / CTC</span><b className="num">{result.netToCtcBps === null ? "—" : formatPercent(result.netToCtcBps, 1)}</b></div>
      </div>
      <div style={{ marginTop: 18 }}>
        <AllocationBar parts={result.allocation} />
      </div>
      <p className="quiet" style={{ marginTop: 12 }}>
        Fixed cash {formatInr(result.compensation.fixedGrossCashPaise)} · Expected variable {formatInr(result.compensation.expectedVariablePaise)} · Unpaid variable {formatInr(result.compensation.unpaidVariablePaise)}
      </p>
    </div>
  );
}
