import type { Metadata } from "next";
import { SalaryExplorer } from "@/features/salary/salary-explorer";

export const metadata: Metadata = { title: "Salary Explorer" };

export default function Page() {
  return <SalaryExplorer />;
}
