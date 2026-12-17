import type { Metadata } from "next";
import PlanView from "./plan";

export const metadata: Metadata = { title: "내 퇴사 계획 — D-Day" };

export default function Page() {
  return <PlanView />;
}
