import type { Metadata } from "next";
import { HomePage } from "@/features/marketing/home-page";

export const metadata: Metadata = { title: "PayScope" };

export default function Page() {
  return <HomePage />;
}
