import { daysBetween } from "./date";

export const manwon = (won: number) => `${Math.trunc(won / 10_000).toLocaleString("ko-KR")}만 원`;

export const months = (m: number) => (m === Infinity ? "무한" : String(m));

const DOW = "일월화수목금토";
export function dateKo(d: string) {
  const dow = DOW[new Date(`${d}T00:00:00Z`).getUTCDay()];
  return `${d.replaceAll("-", ".")} (${dow})`;
}

export function dDay(today: string, target: string) {
  const n = daysBetween(today, target);
  return n === 0 ? "D-DAY" : n > 0 ? `D-${n}` : `D+${-n}`;
}
