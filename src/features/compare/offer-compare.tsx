"use client";

import { Button } from "@/components/ui/button";
import { MoneyField, PercentField, TextField } from "@/components/ui/fields";
import { formatInr } from "@/lib/format/inr";
import { projectOffer } from "@/lib/finance/compare";
import { usePayScope } from "@/store/use-payscope";

const rows = [
  { key: "ctc", label: "CTC" },
  { key: "fixed", label: "Fixed cash" },
  { key: "net", label: "Expected net cash" },
  { key: "monthly", label: "Regular monthly take-home" },
  { key: "living", label: "Annual living costs" },
  { key: "recurring", label: "Recurring annual savings" },
  { key: "first", label: "First-year savings" },
] as const;

export function OfferCompare() {
  const offers = usePayScope((state) => state.offers);
  const tax = usePayScope((state) => state.tax);
  const patchOffer = usePayScope((state) => state.patchOffer);
  const patchOfferDraft = usePayScope((state) => state.patchOfferDraft);
  const addOffer = usePayScope((state) => state.addOffer);
  const removeOffer = usePayScope((state) => state.removeOffer);
  const cloneOffer = usePayScope((state) => state.cloneOffer);
  const applyOffer = usePayScope((state) => state.applyOffer);
  const projections = offers.map((offer) => projectOffer(offer.draft, tax, offer.monthlyLivingPaise, offer.relocationPaise));
  const base = projections[0];
  const max = Math.max(...projections.map((item) => (item.ok ? Math.abs(item.recurringSavingsPaise) : 0)), 1);

  function value(index: number, key: (typeof rows)[number]["key"]): number | null {
    const item = projections[index];
    if (!item?.ok) return null;
    if (key === "ctc") return item.net.compensation.contractedCtcPaise;
    if (key === "fixed") return item.net.compensation.fixedGrossCashPaise;
    if (key === "net") return item.net.annualNetPaise;
    if (key === "monthly") return item.net.regularMonthlyPaise;
    if (key === "living") return item.annualLivingPaise;
    if (key === "recurring") return item.recurringSavingsPaise;
    return item.firstYearSavingsPaise;
  }

  return (
    <div>
      <div className="tool-head">
        <div>
          <p className="eyebrow">Same tax assumptions · separate packages</p>
          <h1 className="display">Offer Compare</h1>
        </div>
        <Button variant="secondary" onClick={addOffer} disabled={offers.length >= 3}>Add offer</Button>
      </div>
      <p className="quiet">Differences are metric by metric. A higher CTC is not treated as the better offer.</p>
      <div className="compare-grid" style={{ "--offers": offers.length } as React.CSSProperties}>
        <div className="compare-row">
          <strong>Metric</strong>
          {offers.map((offer) => <strong key={offer.id}>{offer.name}</strong>)}
        </div>
        {rows.map((row) => (
          <div className="compare-row" key={row.key}>
            <span>{row.label}</span>
            {offers.map((offer, index) => {
              const amount = value(index, row.key);
              const origin = value(0, row.key);
              const delta = amount !== null && origin !== null && index > 0 ? amount - origin : null;
              return (
                <span key={offer.id} className="num">
                  <span className="mobile-name quiet">{offer.name}</span>
                  {amount === null ? "—" : formatInr(amount)}
                  {delta !== null ? <div className="quiet">{delta === 0 ? "Same" : `${delta > 0 ? "Higher" : "Lower"} by ${formatInr(Math.abs(delta))} vs ${offers[0]?.name}`}</div> : null}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <h2 style={{ marginTop: 28 }}>Recurring savings</h2>
      <div className="bar-chart">
        {offers.map((offer, index) => {
          const item = projections[index];
          const amount = item?.ok ? item.recurringSavingsPaise : 0;
          return (
            <div className="bar-line" key={offer.id}>
              <span>{offer.name}</span>
              <div className="bar-track"><span style={{ width: `${(Math.abs(amount) / max) * 100}%`, background: amount < 0 ? "var(--negative)" : undefined }} /></div>
              <span className="num">{item?.ok ? formatInr(amount) : "—"}</span>
            </div>
          );
        })}
      </div>
      {base && !base.ok ? <p className="field-error">{base.errors.join(" ")}</p> : null}
      <div className="columns" style={{ margin: "28px 0", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {offers.map((offer) => (
          <article key={offer.id} className="stage-card">
            <TextField label="Name" value={offer.name} onChange={(name) => patchOffer(offer.id, { name })} />
            <div className="field-row" style={{ marginTop: 10 }}>
              <MoneyField label="Basic pay" valuePaise={offer.draft.basicPaise} onChange={(basicPaise) => patchOfferDraft(offer.id, { basicPaise })} />
              <MoneyField label="HRA" valuePaise={offer.draft.hraPaise} onChange={(hraPaise) => patchOfferDraft(offer.id, { hraPaise })} />
              <MoneyField label="Other cash" valuePaise={offer.draft.otherCashPaise} onChange={(otherCashPaise) => patchOfferDraft(offer.id, { otherCashPaise })} />
              <MoneyField label="Variable bonus" valuePaise={offer.draft.variableBonusPaise} onChange={(variableBonusPaise) => patchOfferDraft(offer.id, { variableBonusPaise })} />
              <PercentField label="Expected payout" value={offer.draft.bonusPayoutPercent} onChange={(bonusPayoutPercent) => patchOfferDraft(offer.id, { bonusPayoutPercent })} />
              <MoneyField label="Monthly living costs" valuePaise={offer.monthlyLivingPaise} onChange={(monthlyLivingPaise) => patchOffer(offer.id, { monthlyLivingPaise })} hint="Recurring. Not part of the package." />
              <MoneyField label="One-time relocation" valuePaise={offer.relocationPaise} onChange={(relocationPaise) => patchOffer(offer.id, { relocationPaise })} hint="Counted only in the first year." />
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              <Button variant="secondary" onClick={() => applyOffer(offer.id)}>Apply to profile</Button>
              <Button variant="ghost" onClick={() => cloneOffer(offer.id)} disabled={offers.length >= 3}>Clone</Button>
              {offers.length > 2 ? <Button variant="ghost" onClick={() => removeOffer(offer.id)}>Remove</Button> : null}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
