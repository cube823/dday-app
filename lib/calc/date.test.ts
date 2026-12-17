import { describe, expect, it } from "vitest";
import { addMonths, daysBetween } from "./date";

describe("addMonths", () => {
  it("월을 더한다", () => expect(addMonths("2026-01-15", 2)).toBe("2026-03-15"));
  it("말일을 넘으면 그 달 말일로 맞춘다", () => expect(addMonths("2026-01-31", 1)).toBe("2026-02-28"));
  it("음수도 된다", () => expect(addMonths("2026-03-31", -1)).toBe("2026-02-28"));
  it("해를 넘긴다", () => expect(addMonths("2026-11-10", 3)).toBe("2027-02-10"));
});

describe("daysBetween", () => {
  it("두 날짜 사이 일수", () => expect(daysBetween("2026-01-01", "2027-01-01")).toBe(365));
  it("윤년", () => expect(daysBetween("2028-01-01", "2029-01-01")).toBe(366));
});
