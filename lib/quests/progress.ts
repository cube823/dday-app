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
