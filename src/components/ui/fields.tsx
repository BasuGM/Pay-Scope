"use client";

import { useId, useState } from "react";
import { editRupees, parseInrToPaise, plainRupees } from "@/lib/format/inr";

function Shell({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (ids: { input: string; described?: string }) => React.ReactNode;
}) {
  const input = useId();
  const extra = useId();
  return (
    <label className="field" htmlFor={input}>
      <span className="field-label">{label}</span>
      {children({ input, described: error || hint ? extra : undefined })}
      {error ? <span id={extra} className="field-error">{error}</span> : hint ? <span id={extra} className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function MoneyField({
  label,
  valuePaise,
  onChange,
  hint,
  error,
}: {
  label: string;
  valuePaise: number;
  onChange: (paise: number) => void;
  hint?: string;
  error?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Shell label={label} hint={hint} error={error}>
      {({ input, described }) => (
        <input
          id={input}
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={described}
          value={draft ?? plainRupees(valuePaise)}
          onFocus={() => setDraft(editRupees(valuePaise))}
          onChange={(event) => {
            setDraft(event.target.value);
            const parsed = parseInrToPaise(event.target.value);
            if (parsed !== null && parsed >= 0) onChange(parsed);
          }}
          onBlur={() => setDraft(null)}
        />
      )}
    </Shell>
  );
}

export function PercentField({
  label,
  value,
  onChange,
  hint,
  min = 0,
  max = 100,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
  min?: number;
  max?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Shell label={label} hint={hint}>
      {({ input, described }) => (
        <input
          id={input}
          inputMode="numeric"
          aria-describedby={described}
          value={draft ?? String(value)}
          onFocus={() => setDraft(String(value))}
          onChange={(event) => {
            setDraft(event.target.value);
            if (!/^-?\d{0,3}$/.test(event.target.value)) return;
            const next = Number(event.target.value);
            if (event.target.value !== "" && event.target.value !== "-" && next >= min && next <= max) onChange(next);
          }}
          onBlur={() => setDraft(null)}
        />
      )}
    </Shell>
  );
}

export function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Shell label={label}>
      {({ input }) => <input id={input} value={value} onChange={(event) => onChange(event.target.value)} />}
    </Shell>
  );
}
