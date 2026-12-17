import { addMonths, daysBetween } from "./date";

// 근로자퇴직급여 보장법 제8조, 근로기준법 제2조(평균임금).
// ponytail: 상여·연차수당 가산과 퇴직연금(DC)은 반영하지 않는다 — 화면에 "참고용"으로 표시.
export function severance(hireDate: string, quitDate: string, annualGross: number): number {
  const tenure = daysBetween(hireDate, quitDate);
  if (tenure < 365) return 0;
  const days3m = daysBetween(addMonths(quitDate, -3), quitDate);
  const daily = ((annualGross / 12) * 3) / days3m;
  return Math.floor((daily * 30 * tenure) / 365);
}
