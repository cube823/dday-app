import { daysBetween } from "../calc/date";
import { dDay } from "../calc/format";

export type Procedure = {
  id: string;
  title: string;
  /** 퇴사일(마지막 근무일) 기준 일수. 음수 = 퇴사 전 */
  offset: number;
  what: string;
  /** 퇴사일 기준 일수 대신 쓰는 월 단위 규칙 */
  rule?: Rule;
  /** true면 법정 기한이 아니라 권장 시점 */
  flex?: boolean;
  source?: { label: string; url: string };
  checked?: string;
};

export type Rule = "nextMonth15" | "nextMonthEnd";

export type Urgency = "done" | "danger" | "urgent" | "warning" | "safe";

const DAY = 86_400_000;
const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const dow = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

// 퇴사 전 할 일은 주말이면 직전 금요일로 당기고, 퇴사 뒤 기한은 다음 월요일로 민다(민법 제161조).
// ponytail: 공휴일은 반영하지 않는다 — 화면에 표시. 공휴일 데이터가 생기면 여기서 함께 건너뛴다.
export function dueDate(quitDate: string, offset: number): string {
  const d = shift(quitDate, offset);
  if (offset === 0) return d;
  const w = dow(d);
  if (w !== 0 && w !== 6) return d;
  if (offset < 0) return shift(d, w === 6 ? -1 : -2);
  return weekdayAfter(d);
}

const weekdayAfter = (d: string) => {
  const w = dow(d);
  return w === 6 ? shift(d, 2) : w === 0 ? shift(d, 1) : d;
};

// nextMonth15: 자격 상실일(퇴사 다음 날)이 속한 달의 다음 달 15일 (국민연금법 시행규칙 제7조·제41조)
// nextMonthEnd: 퇴사한 달의 다음 달 말일 (소득세법 제143조, 퇴사한 달에 마지막 급여를 받는다고 본다)
export function ruleDate(quitDate: string, rule: Rule): string {
  const base = rule === "nextMonth15" ? shift(quitDate, 1) : quitDate;
  const y = +base.slice(0, 4), m = +base.slice(5, 7); // m은 1~12, Date.UTC의 m = 다음 달
  const d = rule === "nextMonth15" ? new Date(Date.UTC(y, m, 15)) : new Date(Date.UTC(y, m + 1, 0));
  return weekdayAfter(d.toISOString().slice(0, 10));
}

// 이전 Electron 앱(src/utils/urgency.ts)의 4단계 기준을 그대로 쓴다.
export function urgency(due: string, today: string, done: boolean): Urgency {
  if (done) return "done";
  const left = daysBetween(today, due);
  if (left <= 0) return "danger";
  if (left <= 2) return "urgent";
  if (left <= 6) return "warning";
  return "safe";
}

const QUIT: Procedure = { id: "quit", title: "마지막 출근", offset: 0, what: "이날이 퇴사일(마지막 근무일)이에요." };

export function buildTimeline(quitDate: string, today: string, done: Record<string, string>, procedures: Procedure[]) {
  return [...procedures, QUIT]
    .map((p) => {
      const due = p.rule ? ruleDate(quitDate, p.rule) : dueDate(quitDate, p.offset);
      return { ...p, due, dDay: dDay(today, due), urgency: urgency(due, today, Boolean(done[p.id])) };
    })
    .sort((a, b) => a.due.localeCompare(b.due) || a.offset - b.offset);
}
