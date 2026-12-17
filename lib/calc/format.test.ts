import { describe, expect, it } from "vitest";
import { manwon, months, dateKo, dDay } from "./format";

describe("format", () => {
  it("원을 만원 단위로", () => expect(manwon(12_340_000)).toBe("1,234만 원"));
  it("만원 미만은 내린다", () => expect(manwon(9_999)).toBe("0만 원"));
  it("음수", () => expect(manwon(-5_000_000)).toBe("-500만 원"));
  it("무한 개월", () => expect(months(Infinity)).toBe("무한"));
  it("개월", () => expect(months(8.4)).toBe("8.4"));
  it("정수 개월은 소수점 없이", () => expect(months(12)).toBe("12"));
  it("날짜와 요일", () => expect(dateKo("2027-09-10")).toBe("2027.09.10 (금)"));
  it("D-Day", () => expect(dDay("2026-01-01", "2026-01-11")).toBe("D-10"));
  it("오늘", () => expect(dDay("2026-01-01", "2026-01-01")).toBe("D-DAY"));
});
