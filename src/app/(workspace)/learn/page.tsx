import type { Metadata } from "next";
import { LearnCenter } from "@/features/learn/learn-center";

export const metadata: Metadata = { title: "Learn" };

export default function Page() {
  return <LearnCenter />;
}
