import type { Metadata } from "next";
import { CareerSimulator } from "@/features/career/career-simulator";

export const metadata: Metadata = { title: "Career Simulator" };

export default function Page() {
  return <CareerSimulator />;
}
