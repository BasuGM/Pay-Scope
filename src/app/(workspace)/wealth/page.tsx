import type { Metadata } from "next";
import { WealthStage } from "@/features/wealth/wealth-stage";

export const metadata: Metadata = { title: "Wealth Projection" };

export default function Page() {
  return <WealthStage />;
}
