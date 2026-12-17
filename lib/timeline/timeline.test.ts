import { describe, expect, it } from "vitest";
import { buildTimeline, dueDate, ruleDate, urgency, type Procedure } from "./timeline";
import { PROCEDURES } from "./procedures";

describe("dueDate", () => {
  it("평일이면 그대로", () => expect(dueDate("2027-03-31", -30)).toBe("2027-03-01"));
  it("퇴사 전 항목이 토요일이면 직전 금요일", () => expect(dueDate("2027-03-31", -4)).toBe("2027-03-26"));
  it("퇴사 뒤 기한이 일요일이면 다음 월요일", () => expect(dueDate("2027-03-31", 11)).toBe("2027-04-12"));
  it("퇴사일 당일은 주말이어도 그대로", () => expect(dueDate("2027-03-27", 0)).toBe("2027-03-27"));
});

describe("urgency", () => {
  it("완료", () => expect(urgency("2027-01-01", "2027-01-05", true)).toBe("done"));
  it("지났거나 오늘이면 위험", () => {
    expect(urgency("2027-01-05", "2027-01-05", false)).toBe("danger");
    expect(urgency("2027-01-01", "2027-01-05", false)).toBe("danger");
  });
  it("2일 남으면 급박", () => expect(urgency("2027-01-07", "2027-01-05", false)).toBe("urgent"));
  it("6일 남으면 주의", () => expect(urgency("2027-01-11", "2027-01-05", false)).toBe("warning"));
  it("7일 남으면 여유", () => expect(urgency("2027-01-12", "2027-01-05", false)).toBe("safe"));
});

describe("buildTimeline", () => {
  const procs: Procedure[] = [
    { id: "after", title: "뒤", offset: 14, what: "", source: { label: "x", url: "https://x" } },
    { id: "before", title: "앞", offset: -30, what: "", source: { label: "x", url: "https://x" } },
  ];
  it("날짜순 정렬, 퇴사일 항목 포함, 완료 반영", () => {
    const t = buildTimeline("2027-03-31", "2027-03-01", { before: "2027-03-01" }, procs);
    expect(t.map((i) => i.id)).toEqual(["before", "quit", "after"]);
    expect(t[0].urgency).toBe("done");
    expect(t[1].due).toBe("2027-03-31");
    expect(t[2].dDay).toBe("D-44");
  });
});

describe("월 단위 규칙", () => {
  it("다음 달 15일: 3/31 퇴사 → 자격 상실 4/1 → 5/15(토) → 5/17(월)", () =>
    expect(ruleDate("2027-03-31", "nextMonth15")).toBe("2027-05-17"));
  it("다음 달 15일: 3/30 퇴사 → 3/31 → 4/15(목)", () => expect(ruleDate("2027-03-30", "nextMonth15")).toBe("2027-04-15"));
  it("다음 달 말일: 3/31 퇴사 → 4/30(금)", () => expect(ruleDate("2027-03-31", "nextMonthEnd")).toBe("2027-04-30"));
});

describe("절차 데이터", () => {
  it("모든 항목에 https 출처와 확인일, id 중복 없음", () => {
    for (const p of PROCEDURES) {
      expect(p.source?.url).toMatch(/^https:\/\//);
      expect(p.checked).toBe("2026-12-17");
    }
    expect(new Set(PROCEDURES.map((p) => p.id)).size).toBe(PROCEDURES.length);
  });
});
