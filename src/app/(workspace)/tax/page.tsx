import type { Metadata } from "next";
import { TaxStudio } from "@/features/tax/tax-studio";

export const metadata: Metadata = { title: "Tax Studio" };

export default function Page() {
  return <TaxStudio />;
}
