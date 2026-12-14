import type { Metadata } from "next";
import { OfferCompare } from "@/features/compare/offer-compare";

export const metadata: Metadata = { title: "Offer Compare" };

export default function Page() {
  return <OfferCompare />;
}
