import { describe, expect, it } from "vitest";
import { fundsOn, runwayMonths, recommendQuitDate, type Plan } from "./runway";

const base: Plan = {
  savings: 20_000_000, netMonthly: 4_000_000, expense: 2_000_000,
  annualGross: 60_000_000, hireDate: "2025-06-01", postIncome: 0, targetMonths: 12,
};

describe("runwayMonths", () => {
  it("자금 ÷ 소진액", () => expect(runwayMonths(20_000_000, 2_000_000, 0)).toBe(10));
  it("퇴사 후 수입이 지출 이상이면 무한", () => expect(runwayMonths(0, 2_000_000, 2_000_000)).toBe(Infinity));
  it("자금 0", () => expect(runwayMonths(0, 2_000_000, 0)).toBe(0));
  it("소수 첫째 자리에서 내린다", () => expect(runwayMonths(10_000_000, 3_000_000, 0)).toBe(3.3));
});

describe("recommendQuitDate", () => {
  it("이미 목표를 넘으면 오늘", () => {
    expect(recommendQuitDate({ ...base, savings: 30_000_000 }, "2026-01-10")?.date).toBe("2026-01-10");
  });
  it("매달 적자라 10년 안에 못 닿으면 null", () => {
    // 매달 -50만, 10년 뒤 자금 ≈ 2천 - 6천 + 퇴직금 약 5천 → 목표(2,400만)에 못 닿는다
    expect(recommendQuitDate({ ...base, netMonthly: 1_500_000 }, "2026-01-10")).toBeNull();
  });
  it("저축이 0이어도 퇴직금이 쌓이면 언젠가 닿는다", () => {
    expect(recommendQuitDate({ ...base, netMonthly: 2_000_000 }, "2026-01-10")).not.toBeNull();
  });
  it("근속 1년을 넘는 달에 퇴직금으로 목표에 닿는다", () => {
    // 5월까지 11개월분(퇴직금 0) → 2026-06-10 근속 374일, 퇴직금이 생겨 14.5개월
    const r = recommendQuitDate({ ...base, savings: 14_000_000 }, "2026-01-10");
    expect(r?.date).toBe("2026-06-10");
    expect(r?.months).toBe(5);
  });
});

describe("fundsOn", () => {
  it("그 날짜까지 다 채운 달 수만큼 저축하고, 그날 기준 퇴직금을 더한다", () => {
    // 2026-01-10 → 2026-04-09: 2개월 채움(3/10까지), 4/10에 3개월
    expect(fundsOn(base, "2026-01-10", "2026-04-09").saved).toBe(2 * 2_000_000);
    expect(fundsOn(base, "2026-01-10", "2026-04-10").saved).toBe(3 * 2_000_000);
  });
  it("오늘이나 지난 날짜는 저축 0", () => expect(fundsOn(base, "2026-01-10", "2025-12-01").saved).toBe(0));
});
