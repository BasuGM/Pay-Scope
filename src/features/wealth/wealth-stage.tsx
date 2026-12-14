"use client";

import { TrendChart } from "@/components/finance/trend-chart";
import { Button } from "@/components/ui/button";
import { MoneyField, PercentField } from "@/components/ui/fields";
import { formatCompactInr, formatInr } from "@/lib/format/inr";
import { projectCashflow } from "@/lib/finance/cashflow";
import { projectNet } from "@/lib/finance/net";
import { projectWealth } from "@/lib/finance/wealth";
import { usePayScope } from "@/store/use-payscope";

export function WealthStage() {
  const wealth = usePayScope((state) => state.wealth);
  const expenses = usePayScope((state) => state.expenses);
  const profile = usePayScope((state) => state.profile);
  const tax = usePayScope((state) => state.tax);
  const override = usePayScope((state) => state.incomeOverridePaise);
  const patchWealth = usePayScope((state) => state.patchWealth);
  const useSavings = usePayScope((state) => state.useSavingsInWealth);
  const net = projectNet(profile, tax);
  const income = override ?? (net.ok ? Math.max(0, net.regularMonthlyPaise) : 0);
  const flow = projectCashflow(income, expenses);
  const monthly = wealth.savingsSource === "linked" && flow.ok ? flow.plannedSavingsPaise : wealth.monthlyPaise;
  const projection = projectWealth({ ...wealth, monthlyPaise: monthly });

  return (
    <div>
      <div className="tool-head">
        <div>
          <p className="eyebrow">Hypothetical · taxes and fees excluded</p>
          <h1 className="display">Wealth Projection</h1>
        </div>
        <Button variant="secondary" onClick={useSavings}>Use Money Flow savings</Button>
      </div>
      {projection.ok ? (
        <>
          <p className="metric-label">Nominal corpus</p>
          <p className="metric-value num">{formatCompactInr(projection.baseline.corpusPaise)}</p>
          <p className="metric-note">
            {formatInr(projection.baseline.realCorpusPaise)} in today’s prices.
            {projection.alternative ? ` At ${((wealth.annualReturnBps + wealth.altDeltaBps) / 100).toFixed(1)}%, about ${formatCompactInr(projection.alternative.corpusPaise)}.` : ""}
            {" "}Returns are not guaranteed and this is not a recommendation.
          </p>
          <TrendChart
            label="Contributed principal and investment gain over time"
            categories={projection.baseline.points.map((point) => `Y${point.year}`)}
            series={[
              { name: "Contributed", values: projection.baseline.points.map((point) => point.principalPaise), kind: "bar", stack: "corpus" },
              { name: "Gain", values: projection.baseline.points.map((point) => Math.max(0, point.gainPaise)), kind: "bar", stack: "corpus" },
              { name: "Corpus", values: projection.baseline.points.map((point) => point.corpusPaise), kind: "line" },
            ]}
          />
          {projection.baseline.gainPaise < 0 ? <p className="callout warning">The corpus is below what you contributed. The loss is {formatInr(Math.abs(projection.baseline.gainPaise))} and is not drawn as a negative stack.</p> : null}
          <div className="stat-grid" style={{ marginTop: 16 }}>
            <div className="stat"><span className="quiet">Contributed</span><b className="num">{formatInr(projection.baseline.principalPaise)}</b></div>
            <div className="stat"><span className="quiet">{projection.baseline.gainPaise >= 0 ? "Gain" : "Loss"}</span><b className="num">{formatInr(projection.baseline.gainPaise)}</b></div>
            <div className="stat"><span className="quiet">Monthly contribution</span><b className="num">{formatInr(monthly)}</b></div>
          </div>
        </>
      ) : <p className="callout warning">{projection.errors.join(" ")}</p>}
      <div className="field-row two" style={{ marginTop: 18 }}>
        <MoneyField label="Monthly contribution" valuePaise={monthly} onChange={(monthlyPaise) => patchWealth({ monthlyPaise })} hint={wealth.savingsSource === "linked" ? "Linked to planned savings. Editing it keeps your own figure." : "Your figure. Money Flow will not overwrite it."} />
        <MoneyField label="Starting corpus" valuePaise={wealth.startingPaise} onChange={(startingPaise) => patchWealth({ startingPaise })} />
        <PercentField label="Annual return" value={wealth.annualReturnBps / 100} min={-99} max={100} onChange={(value) => patchWealth({ annualReturnBps: Math.round(value * 100) })} hint="Must be greater than −100% and at most 100%." />
        <PercentField label="Yearly contribution step-up" value={wealth.stepUpBps / 100} min={-50} max={100} onChange={(value) => patchWealth({ stepUpBps: Math.round(value * 100) })} />
        <PercentField label="Years" value={wealth.years} max={40} onChange={(years) => patchWealth({ years: Math.max(1, years) })} />
        <PercentField label="Inflation" value={wealth.inflationBps / 100} max={20} onChange={(value) => patchWealth({ inflationBps: value * 100 })} />
        <PercentField label="Alternative return gap" value={wealth.altDeltaBps / 100} min={-50} max={50} onChange={(value) => patchWealth({ altDeltaBps: Math.round(value * 100) })} hint="Percentage points added to the annual return for the second figure." />
      </div>
      <p className="quiet">Each month the corpus grows by the effective monthly rate, then the contribution is added. The contribution steps up after every 12th deposit. The monthly rate is (1 + annual return) to the power of 1/12, minus 1.</p>
    </div>
  );
}
