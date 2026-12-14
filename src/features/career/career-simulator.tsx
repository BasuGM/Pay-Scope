"use client";

import { TrendChart } from "@/components/finance/trend-chart";
import { Button } from "@/components/ui/button";
import { MoneyField, PercentField, TextField } from "@/components/ui/fields";
import { Segmented } from "@/components/ui/segmented";
import { formatInr } from "@/lib/format/inr";
import { projectCareer, stayScenario, type CareerEvent } from "@/lib/finance/career";
import { usePayScope } from "@/store/use-payscope";

export function CareerSimulator() {
  const career = usePayScope((state) => state.career);
  const patchCareer = usePayScope((state) => state.patchCareer);
  const addCareerEvent = usePayScope((state) => state.addCareerEvent);
  const removeCareerEvent = usePayScope((state) => state.removeCareerEvent);
  const useProfileCtc = usePayScope((state) => state.useProfileCtc);
  const stay = projectCareer(stayScenario(career));
  const moving = projectCareer(career);
  const failed = !stay.ok ? stay : !moving.ok ? moving : null;

  return (
    <div>
      <div className="tool-head">
        <div>
          <p className="eyebrow">Gross compensation · not a forecast</p>
          <h1 className="display">Career Simulator</h1>
        </div>
        <Button variant="secondary" onClick={useProfileCtc}>Use profile CTC</Button>
      </div>
      <p className="quiet">An event replaces that year’s regular increment. A promotion beats a switch in the same year. A break pays nothing that year and still lets the underlying rate update.</p>
      {failed ? <p className="callout warning">{failed.errors.join(" ")}</p> : null}
      {stay.ok && moving.ok ? (
        <TrendChart
          label="Stay and switch gross compensation by year"
          categories={moving.years.map((year) => `Y${year.year}`)}
          series={[
            { name: "Stay", values: stay.years.map((year) => year.earnedPaise) },
            { name: "With switches", values: moving.years.map((year) => year.earnedPaise), dashed: true },
          ]}
        />
      ) : null}
      <div className="stat-grid" style={{ margin: "16px 0 22px" }}>
        <div className="stat"><span className="quiet">Total earned, with switches</span><b className="num">{moving.ok ? formatInr(moving.totalEarnedPaise) : "—"}</b></div>
        <div className="stat"><span className="quiet">Final annual rate</span><b className="num">{moving.ok ? formatInr(moving.finalRatePaise) : "—"}</b></div>
        <div className="stat"><span className="quiet">Final rate in today’s prices</span><b className="num">{moving.ok ? formatInr(moving.finalRealRatePaise) : "—"}</b></div>
      </div>
      <div className="field-row two">
        <MoneyField label="Starting annual compensation" valuePaise={career.startingPaise} onChange={(startingPaise) => patchCareer({ startingPaise })} />
        <PercentField label="Ordinary annual increment" value={career.annualIncrementBps / 100} max={100} onChange={(value) => patchCareer({ annualIncrementBps: value * 100 })} />
        <PercentField label="Switch increment" value={career.switchIncrementBps / 100} max={200} onChange={(value) => patchCareer({ switchIncrementBps: value * 100 })} />
        <PercentField label="Years between switches" value={career.switchEveryYears} max={30} onChange={(switchEveryYears) => patchCareer({ switchEveryYears })} hint="Zero means no scheduled switch." />
        <PercentField label="Inflation" value={career.inflationBps / 100} max={20} onChange={(value) => patchCareer({ inflationBps: value * 100 })} />
        <PercentField label="Years" value={career.years} max={30} onChange={(years) => patchCareer({ years: Math.max(5, years) })} hint="5 to 30." />
      </div>
      <div className="group">
        <h2>Events</h2>
        {career.events.map((event) => (
          <div key={event.id} className="field-row two">
            <TextField label="Label" value={event.label} onChange={(label) => patchCareer({ events: career.events.map((item) => item.id === event.id ? { ...item, label } : item) })} />
            <PercentField label="Year" value={event.year} max={30} onChange={(year) => patchCareer({ events: career.events.map((item) => item.id === event.id ? { ...item, year } : item) })} />
            <Segmented
              label={`${event.label} type`}
              value={event.type}
              onChange={(type) => patchCareer({ events: career.events.map((item) => item.id === event.id ? { ...item, type } : item) })}
              options={[{ value: "promotion", label: "Promotion" }, { value: "switch", label: "Switch" }, { value: "break", label: "Break" }]}
            />
            {event.type !== "break" ? (
              <PercentField label="Increment" value={(event.incrementBps ?? 0) / 100} max={200} onChange={(value) => patchCareer({ events: career.events.map((item) => item.id === event.id ? { ...item, incrementBps: value * 100 } : item) })} />
            ) : null}
            <Button variant="ghost" onClick={() => removeCareerEvent(event.id)}>Remove</Button>
          </div>
        ))}
        <Button
          variant="secondary"
          onClick={() => {
            const event: CareerEvent = { id: crypto.randomUUID(), year: 3, type: "promotion", incrementBps: 1000, label: "New event" };
            addCareerEvent(event);
          }}
        >
          Add event
        </Button>
      </div>
      {moving.ok ? (
        <details className="disclosure" open>
          <summary>Year by year</summary>
          <table className="data-table">
            <thead><tr><th>Year</th><th>Rate</th><th>Earned</th><th>Real earned</th><th>What happened</th></tr></thead>
            <tbody>
              {moving.years.map((year) => (
                <tr key={year.year}>
                  <td>{year.year}</td>
                  <td className="num">{formatInr(year.ratePaise)}</td>
                  <td className="num">{formatInr(year.earnedPaise)}</td>
                  <td className="num">{formatInr(year.realEarnedPaise)}</td>
                  <td>{year.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ) : null}
    </div>
  );
}
