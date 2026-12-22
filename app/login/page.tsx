import type { Metadata } from "next";
import Login from "./login";

export const metadata: Metadata = { title: "계획 저장하기 — D-Day" };

export default function Page() {
  return <Login />;
}
