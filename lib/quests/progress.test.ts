import { describe, expect, it } from "vitest";
import { complete, levelFromXp, MAX_XP, nextLevelAt, nextStreak, parseTrip, shownStreak, switchPurpose, type Trip } from "./progress";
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

describe("switchPurpose", () => {
  const trip: Trip = {
    quitDate: "2027-03-31", purpose: "job", done: {}, xp: 200, streak: 1, lastActive: "2027-01-10",
    quests: [
      { id: "job-resume", title: "이력서", difficulty: "normal", doneAt: "2027-01-10" },
      { id: "job-mock", title: "모의 면접", difficulty: "normal", doneAt: null },
      { id: "custom-1", title: "내 퀘스트", difficulty: "easy", doneAt: null },
    ],
  };
  it("끝낸 퀘스트와 직접 만든 퀘스트는 남기고, 안 끝낸 추천만 새 목적으로 바꾼다", () => {
    const t = switchPurpose(trip, "rest");
    expect(t.purpose).toBe("rest");
    expect(t.quests.map((q) => q.id)).toEqual(["job-resume", "custom-1", ...CATALOG.rest.map((q) => q.id)]);
    expect(t.xp).toBe(200);
  });
});

describe("parseTrip", () => {
  it("깨진 값은 null", () => {
    expect(parseTrip(null)).toBeNull();
    expect(parseTrip("{oops")).toBeNull();
    expect(parseTrip(JSON.stringify({ quitDate: "x" }))).toBeNull();
  });
  it("정상 값은 그대로, 빠진 칸은 기본값", () => {
    const t = parseTrip(JSON.stringify({ quitDate: "2027-03-31", purpose: "rest" }));
    expect(t?.quitDate).toBe("2027-03-31");
    expect(t?.quests.length).toBe(CATALOG.rest.length);
    expect(t?.xp).toBe(0);
  });
});

describe("저장값 경계", () => {
  it("없는 날짜(13월 45일)는 null", () => expect(parseTrip(JSON.stringify({ quitDate: "2027-13-45" }))).toBeNull());
  it("XP가 터무니없이 크면 상한으로 자른다", () => {
    const t = parseTrip(JSON.stringify({ quitDate: "2027-03-31", xp: 1e300 }));
    expect(t?.xp).toBe(MAX_XP);
    expect(levelFromXp(MAX_XP)).toBeGreaterThan(1);
  });
});

describe("shownStreak", () => {
  it("어제나 오늘 활동했으면 그대로", () => {
    expect(shownStreak(3, "2027-01-09", "2027-01-10")).toBe(3);
    expect(shownStreak(3, "2027-01-10", "2027-01-10")).toBe(3);
  });
  it("하루 넘게 비었으면 0", () => expect(shownStreak(3, "2027-01-07", "2027-01-10")).toBe(0));
});

describe("없는 날짜 더", () => {
  it.each(["2027-02-31", "2027-00-10", "2027-04-31"])("%s는 null", (d) => expect(parseTrip(JSON.stringify({ quitDate: d }))).toBeNull());
});
