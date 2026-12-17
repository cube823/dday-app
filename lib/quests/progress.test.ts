import { describe, expect, it } from "vitest";
import { complete, levelFromXp, nextLevelAt, nextStreak, type Trip } from "./progress";
import { CATALOG, PURPOSES } from "./catalog";

describe("level", () => {
  it.each([[0, 1], [149, 1], [150, 2], [449, 2], [450, 3]])("%i XP → 레벨 %i", (xp, lv) => expect(levelFromXp(xp)).toBe(lv));
  it("다음 레벨까지 누적 XP", () => {
    expect(nextLevelAt(1)).toBe(150);
    expect(nextLevelAt(2)).toBe(450);
  });
});

describe("nextStreak", () => {
  it("어제 활동이면 +1", () => expect(nextStreak(3, "2027-01-09", "2027-01-10")).toBe(4));
  it("오늘 이미 했으면 그대로", () => expect(nextStreak(3, "2027-01-10", "2027-01-10")).toBe(3));
  it("하루 넘게 비면 1", () => expect(nextStreak(3, "2027-01-08", "2027-01-10")).toBe(1));
  it("처음이면 1", () => expect(nextStreak(0, null, "2027-01-10")).toBe(1));
});

describe("complete", () => {
  const trip: Trip = {
    quitDate: "2027-03-31", purpose: "job", done: {}, xp: 100, streak: 2, lastActive: "2027-01-09",
    quests: [{ id: "q1", title: "포트폴리오", difficulty: "hard", doneAt: null }],
  };
  it("XP·연속 기록·완료일을 반영", () => {
    const t = complete(trip, "q1", "2027-01-10");
    expect(t.xp).toBe(300);
    expect(t.streak).toBe(3);
    expect(t.lastActive).toBe("2027-01-10");
    expect(t.quests[0].doneAt).toBe("2027-01-10");
  });
  it("이미 완료한 퀘스트는 그대로", () => {
    const once = complete(trip, "q1", "2027-01-10");
    expect(complete(once, "q1", "2027-01-11")).toBe(once);
  });
});

describe("catalog", () => {
  it("목적마다 퀘스트 5개 이상, id 중복 없음", () => {
    const ids = PURPOSES.flatMap((p) => CATALOG[p.id].map((q) => q.id));
    for (const p of PURPOSES) expect(CATALOG[p.id].length).toBeGreaterThanOrEqual(5);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
