const whole = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const exact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInr(paise: number, mode: "round" | "exact" = "round"): string {
  if (!Number.isFinite(paise)) return "—";
  return (mode === "exact" ? exact : whole).format(paise / 100);
}

export function formatCompactInr(paise: number): string {
  if (!Number.isFinite(paise)) return "—";
  const rupees = paise / 100;
  const sign = rupees < 0 ? "−" : "";
  const abs = Math.abs(rupees);
  if (abs >= 1_00_00_000) return `${sign}₹${trim(abs / 1_00_00_000)} Cr`;
  if (abs >= 1_00_000) return `${sign}₹${trim(abs / 1_00_000)} L`;
  return formatInr(paise);
}

function trim(value: number): string {
  const digits = value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return value.toFixed(digits).replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1");
}

const grouped = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function plainRupees(paise: number): string {
  if (!Number.isFinite(paise)) return "";
  return grouped.format(paise / 100);
}

export function editRupees(paise: number): string {
  const rupees = paise / 100;
  if (!Number.isFinite(rupees)) return "";
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
}

/** Accepts Indian grouping and an optional rupee sign. Two decimal places at most. */
export function parseInrToPaise(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return null;
  if (!/^-?\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

export function formatPercent(bps: number, digits = 1): string {
  if (!Number.isFinite(bps)) return "—";
  const value = bps / 100;
  return `${value.toFixed(digits).replace(/\.0$/, "")}%`;
}
