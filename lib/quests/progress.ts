import { addMonths, daysBetween } from "../calc/date";
import { CATALOG, type PurposeId } from "./catalog";

export type Difficulty = "easy" | "normal" | "hard" | "epic";
export const XP: Record<Difficulty, number> = { easy: 50, normal: 100, hard: 200, epic: 500 };
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "쉬움", normal: "보통", hard: "어려움", epic: "에픽" };

export type Quest = { id: string; title: string; difficulty: Difficulty; doneAt: string | null };

export type Trip = {
  quitDate: string;
  purpose: PurposeId;
  done: Record<string, string>;
  quests: Quest[];
  xp: number;
  streak: number;
  lastActive: string | null;
};

// 이전 Electron 앱 공식: 레벨 N → N+1에 N × 150 XP(누적).
export function nextLevelAt(level: number): number {
  let total = 0;
  for (let l = 1; l <= level; l++) total += l * 150;
  return total;
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (xp >= nextLevelAt(level)) level++;
  return level;
}

export function nextStreak(streak: number, lastActive: string | null, today: string): number {
  if (!lastActive) return 1;
  const gap = daysBetween(lastActive, today);
  if (gap === 0) return Math.max(streak, 1);
  if (gap === 1) return streak + 1;
  return 1;
}

/** 화면에 보일 연속 기록: 마지막 활동이 어제보다 오래됐으면 이미 끊긴 것이다. */
export function shownStreak(streak: number, lastActive: string | null, today: string): number {
  return lastActive && daysBetween(lastActive, today) <= 1 ? streak : 0;
}

export function complete(trip: Trip, id: string, today: string): Trip {
  const q = trip.quests.find((x) => x.id === id);
  if (!q || q.doneAt) return trip;
  return {
    ...trip,
    quests: trip.quests.map((x) => (x.id === id ? { ...x, doneAt: today } : x)),
    xp: trip.xp + XP[q.difficulty],
    streak: nextStreak(trip.streak, trip.lastActive, today),
    lastActive: today,
  };
}

export const seedQuests = (purpose: PurposeId): Quest[] => CATALOG[purpose].map((q) => ({ ...q, doneAt: null }));

export function newTrip(quitDate: string | null, today: string, purpose: PurposeId = "job"): Trip {
  return {
    quitDate: quitDate ?? addMonths(today, 3),
    purpose,
    done: {},
    quests: seedQuests(purpose),
    xp: 0,
    streak: 0,
    lastActive: null,
  };
}

const isCatalog = (id: string) => Object.values(CATALOG).some((list) => list.some((q) => q.id === id));

// 끝낸 퀘스트와 직접 만든 퀘스트는 남기고, 안 끝낸 추천 퀘스트만 새 목적의 추천으로 바꾼다.
export function switchPurpose(trip: Trip, purpose: PurposeId): Trip {
  const kept = trip.quests.filter((q) => q.doneAt || !isCatalog(q.id));
  const keptIds = new Set(kept.map((q) => q.id));
  return { ...trip, purpose, quests: [...kept, ...seedQuests(purpose).filter((q) => !keptIds.has(q.id))] };
}

export function addQuest(trip: Trip, id: string, title: string, difficulty: Difficulty): Trip {
  return { ...trip, quests: [...trip.quests, { id, title, difficulty, doneAt: null }] };
}

export function toggleStep(trip: Trip, id: string, today: string): Trip {
  const done = { ...trip.done };
  if (done[id]) delete done[id];
  else done[id] = today;
  return { ...trip, done };
}

const DATE = /^(19|20)\d{2}-\d{2}-\d{2}$/;
// 형식뿐 아니라 실제로 있는 날짜인지(13월·45일 거부) 확인한다.
const isRealDate = (d: unknown): d is string =>
  typeof d === "string" &&
  DATE.test(d) &&
  !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) &&
  new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
// ponytail: 레벨 계산이 반복문이라 상한을 둔다. 1천만 XP ≈ 레벨 365, 실사용에선 닿지 않는다.
export const MAX_XP = 10_000_000;
const DIFFS = Object.keys(XP);

// 저장된 값은 믿지 않는다: 퇴사일이 없거나 깨지면 null(새로 시작), 나머지 칸은 걸러서 기본값으로.
export function parseTrip(raw: string | null): Trip | null {
  if (!raw) return null;
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!v || typeof v !== "object" || !isRealDate(v.quitDate)) return null;
  const purpose = (Object.keys(CATALOG) as PurposeId[]).find((p) => p === v.purpose) ?? "job";
  const quests = Array.isArray(v.quests)
    ? (v.quests as Quest[]).filter(
        (q) => q && typeof q.id === "string" && typeof q.title === "string" && DIFFS.includes(q.difficulty),
      ).map((q) => ({ ...q, doneAt: typeof q.doneAt === "string" ? q.doneAt : null }))
    : seedQuests(purpose);
  const done: Record<string, string> = {};
  if (v.done && typeof v.done === "object")
    for (const [k, d] of Object.entries(v.done)) if (typeof d === "string") done[k] = d;
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.min(Math.floor(x), MAX_XP) : 0);
  return {
    quitDate: v.quitDate,
    purpose,
    done,
    quests,
    xp: num(v.xp),
    streak: num(v.streak),
    lastActive: isRealDate(v.lastActive) ? v.lastActive : null,
  };
}
