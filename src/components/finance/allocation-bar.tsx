import { formatInr } from "@/lib/format/inr";

const tones = ["var(--ink)", "var(--positive)", "var(--muted-ink)", "var(--accent)", "var(--border)"];

export function AllocationBar({ parts }: { parts: Array<{ label: string; paise: number }> }) {
  const total = parts.reduce((sum, part) => sum + part.paise, 0);
  if (total <= 0) return <p className="quiet">Nothing to allocate yet.</p>;
  return (
    <div>
      <div className="allocation" aria-hidden="true">
        {parts.map((part, index) => (
          <span key={part.label} style={{ width: `${(part.paise / total) * 100}%`, background: tones[index % tones.length] }} />
        ))}
      </div>
      <ul className="legend">
        {parts.map((part, index) => (
          <li key={part.label}>
            <i className="swatch" style={{ background: tones[index % tones.length] }} aria-hidden="true" />
            <span>{part.label}</span>
            <b className="num">{formatInr(part.paise)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
