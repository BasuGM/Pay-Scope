import type { Metadata } from "next";
import { MoneyFlow } from "@/features/cashflow/money-flow";

export const metadata: Metadata = { title: "Money Flow" };

export default function Page() {
  return <MoneyFlow />;
}
