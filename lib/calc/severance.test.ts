import { describe, expect, it } from "vitest";
import { severance } from "./severance";

describe("severance", () => {
  it("근속 1년 미만이면 0", () => expect(severance("2026-01-01", "2026-12-31", 60_000_000)).toBe(0));
  it("정확히 365일이면 받는다", () => expect(severance("2025-01-01", "2026-01-01", 60_000_000)).toBeGreaterThan(0));
  it("연봉 6천, 3년(1096일), 퇴직일 2026-01-01", () => {
    // 이전 3개월 2025-10-01~12-31 = 92일, 임금 1,500만 → 1일 163,043.47…
    // × 30 × 1096 / 365 = 14,687,313.87… → 내림
    expect(severance("2023-01-01", "2026-01-01", 60_000_000)).toBe(14_687_313);
  });
});
