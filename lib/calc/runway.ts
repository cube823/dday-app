import { addMonths } from "./date";
import { severance } from "./severance";

export type Plan = {
  savings: number;
  netMonthly: number;
  expense: number;
  annualGross: number;
  hireDate: string;
  postIncome: number;
  targetMonths: number;
};

export function runwayMonths(funds: number, expense: number, postIncome: number): number {
  const burn = expense - postIncome;
  if (burn <= 0) return Infinity;
  return Math.floor((Math.max(funds, 0) / burn) * 10) / 10;
}

export function fundsAt(p: Plan, today: string, k: number) {
  const date = addMonths(today, k);
  const saved = k * (p.netMonthly - p.expense);
  const sev = severance(p.hireDate, date, p.annualGross);
  return { date, saved, severance: sev, total: p.savings + saved + sev };
}

const MAX_MONTHS = 120; // ponytail: 10년 넘게 걸리는 계획은 "어렵다"로 본다

export function recommendQuitDate(p: Plan, today: string) {
  for (let k = 0; k <= MAX_MONTHS; k++) {
    const f = fundsAt(p, today, k);
    if (runwayMonths(f.total, p.expense, p.postIncome) >= p.targetMonths) return { ...f, months: k };
  }
  return null;
}

/** 특정 날짜에 퇴사할 때의 자금. 그날까지 다 채운 달 수만큼 저축한다. */
export function fundsOn(p: Plan, today: string, date: string) {
  let k = 0;
  while (k < MAX_MONTHS && addMonths(today, k + 1) <= date) k++;
  const saved = k * (p.netMonthly - p.expense);
  const sev = severance(p.hireDate, date, p.annualGross);
  return { date, saved, severance: sev, total: p.savings + saved + sev };
}
