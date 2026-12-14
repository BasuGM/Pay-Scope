"use client";

import { FlowChart } from "@/components/finance/flow-chart";
import { Button } from "@/components/ui/button";
import { MoneyField, TextField } from "@/components/ui/fields";
import { Segmented } from "@/components/ui/segmented";
import { formatInr, formatPercent } from "@/lib/format/inr";
import { projectCashflow } from "@/lib/finance/cashflow";
import { projectNet } from "@/lib/finance/net";
import { usePayScope } from "@/store/use-payscope";

export function MoneyFlow() {
  const profile = usePayScope((state) => state.profile);
  const tax = usePayScope((state) => state.tax);
  const expenses = usePayScope((state) => state.expenses);
  const override = usePayScope((state) => state.incomeOverridePaise);
  const setIncomeOverride = usePayScope((state) => state.setIncomeOverride);
  const patchCategory = usePayScope((state) => state.patchCategory);
  const addCategory = usePayScope((state) => state.addCategory);
  const removeCategory = usePayScope((state) => state.removeCategory);
  const useSavings = usePayScope((state) => state.useSavingsInWealth);
  const net = projectNet(profile, tax);
  const imported = net.ok ? Math.max(0, net.regularMonthlyPaise) : 0;
  const income = override ?? imported;
  const flow = projectCashflow(income, expenses);

  return (
    <div>
      <div className="tool-head">
        <div>
          <p className="eyebrow">Monthly</p>
          <h1 className="display">Money Flow</h1>
        </div>
        <Button onClick={useSavings}>Use savings in Wealth</Button>
      </div>
      <div className="salary-grid">
        <div>
          {flow.ok ? <FlowChart links={flow.links} label="Monthly income flowing to spending, savings, and unallocated cash" /> : <p className="field-error">{flow.errors.join(" ")}</p>}
          <details className="disclosure">
            <summary>Same figures as a table</summary>
            <table className="data-table">
              <thead><tr><th>From</th><th>To</th><th>Amount</th></tr></thead>
              <tbody>
                {flow.ok ? flow.links.map((link) => (
                  <tr key={`${link.from}-${link.to}`}><td>{link.from}</td><td>{link.to}</td><td className="num">{formatInr(link.paise)}</td></tr>
                )) : null}
              </tbody>
            </table>
          </details>
          <div className="group">
            <h2>Categories</h2>
            {expenses.map((category) => (
              <div key={category.id} className="category-row">
                <TextField label="Name" value={category.name} onChange={(name) => patchCategory(category.id, { name })} />
                <MoneyField label="Monthly amount" valuePaise={category.monthlyPaise} onChange={(monthlyPaise) => patchCategory(category.id, { monthlyPaise })} />
                <Segmented
                  label={`${category.name} kind`}
                  value={category.kind}
                  onChange={(kind) => patchCategory(category.id, { kind })}
                  options={[{ value: "spend", label: "Spending" }, { value: "save", label: "Savings" }]}
                />
                <Button variant="ghost" onClick={() => removeCategory(category.id)}>Remove</Button>
              </div>
            ))}
            <div style={{ display: "flex", gap: 8 }}>
              <Button variant="secondary" onClick={() => addCategory("spend")}>Add spending</Button>
              <Button variant="secondary" onClick={() => addCategory("save")}>Add savings</Button>
            </div>
          </div>
        </div>
        <aside className="inspector">
          <p className="metric-label">{flow.ok && flow.deficitPaise > 0 ? "Monthly deficit" : "Left unallocated"}</p>
          <p className="metric-value num">{flow.ok ? formatInr(flow.deficitPaise || flow.unallocatedPaise) : "—"}</p>
          <p className="metric-note">Planned savings are not also counted as unallocated cash.</p>
          {flow.ok && flow.deficitPaise > 0 ? <p className="callout warning">Spending and savings exceed income. The shortfall is a separate source, not a negative link.</p> : null}
          <div className="stat-grid">
            <div className="stat"><span className="quiet">Income</span><b className="num">{formatInr(income)}</b></div>
            <div className="stat"><span className="quiet">Spending</span><b className="num">{flow.ok ? formatInr(flow.spendingPaise) : "—"}</b></div>
            <div className="stat"><span className="quiet">Savings rate</span><b className="num">{flow.ok && flow.savingsRateBps !== null ? formatPercent(flow.savingsRateBps, 1) : "—"}</b></div>
          </div>
          <p className="quiet">Imported regular monthly take-home is {formatInr(imported)}.</p>
          {override === null ? (
            <Button variant="secondary" onClick={() => setIncomeOverride(imported)}>Override income</Button>
          ) : (
            <>
              <MoneyField label="Monthly income override" valuePaise={override} onChange={setIncomeOverride} />
              <Button variant="ghost" onClick={() => setIncomeOverride(null)}>Use calculated pay</Button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
