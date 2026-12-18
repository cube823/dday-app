"use client";

import { useMemo, useSyncExternalStore } from "react";
import { todayISO } from "./calc/date";

// localStorage를 외부 저장소로 읽는다. 서버 렌더에서는 null → 정적 HTML과 하이드레이션이 어긋나지 않는다.
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useStored<T>(key: string, parse: (raw: string | null) => T): T {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
  return useMemo(() => parse(raw), [raw, parse]);
}

export const notify = () => listeners.forEach((l) => l());

// 로그인 중이면 sync가 여기에 저장 예약을 건다
let onWrite: (() => void) | null = null;
export const setOnWrite = (f: (() => void) | null) => {
  onWrite = f;
};

export function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  notify();
  onWrite?.();
}

const noop = () => () => {};
export const useToday = () => useSyncExternalStore(noop, () => todayISO(), () => null);
