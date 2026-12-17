import type { Plan } from "./calc/runway";

// 화면 입력은 만원 단위 문자열로 두고, 계산할 때 원으로 바꾼다.
export type Form = {
  savings: string;
  netMonthly: string;
  expense: string;
  annualGross: string;
  hireDate: string;
  postIncome: string;
  targetMonths: number;
};

export const DEFAULT: Form = {
  savings: "500",
  netMonthly: "350",
  expense: "200",
  annualGross: "5500",
  hireDate: "2023-03-02",
  postIncome: "0",
  targetMonths: 12,
};


const MONEY = ["savings", "netMonthly", "expense", "annualGross", "postIncome"] as const;
// 입력 중인 연도(0002-…)나 깨진 값은 날짜로 쓰지 않는다.
export const isDate = (d: unknown): d is string => typeof d === "string" && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(d);

// 저장된 값은 믿지 않는다: 깨진 칸은 기본값으로 돌려 화면이 멈추지 않게 한다.
export function parseForm(raw: string | null): Form {
  if (!raw) return DEFAULT;
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(raw);
  } catch {
    return DEFAULT;
  }
  if (!v || typeof v !== "object") return DEFAULT;
  const f = { ...DEFAULT };
  for (const k of MONEY) if (typeof v[k] === "string") f[k] = v[k] as string;
  if (typeof v.hireDate === "string") f.hireDate = v.hireDate; // 표시는 그대로, 계산은 isDate로 거른다
  const t = Number(v.targetMonths);
  if (Number.isInteger(t) && t >= 1 && t <= 120) f.targetMonths = t;
  return f;
}

const won = (s: string) => Math.max(Number(s.replace(/[^\d]/g, "")) || 0, 0) * 10_000;

export function toPlan(f: Form, today: string): Plan {
  return {
    savings: won(f.savings),
    netMonthly: won(f.netMonthly),
    expense: won(f.expense),
    annualGross: won(f.annualGross),
    hireDate: isDate(f.hireDate) ? f.hireDate : today,
    postIncome: won(f.postIncome),
    targetMonths: f.targetMonths,
  };
}
