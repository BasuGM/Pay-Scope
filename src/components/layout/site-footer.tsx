import Link from "next/link";
import { tools } from "@/lib/routes";

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <p className="wordmark">PayScope.</p>
          <p className="quiet">Estimates for an ordinary resident salaried person under 60. Not filing advice, not employer TDS, and not an investment recommendation.</p>
        </div>
        <div>
          <p className="eyebrow">Tools</p>
          {tools.map((tool) => (
            <p key={tool.href}><Link href={tool.href}>{tool.label}</Link></p>
          ))}
        </div>
        <div>
          <p className="eyebrow">Method</p>
          <p><Link href="/learn">How the numbers are made</Link></p>
          <p className="quiet">Tax year 2026–27, Income-tax Act, 2025. Calculations stay in this browser.</p>
        </div>
      </div>
    </footer>
  );
}
