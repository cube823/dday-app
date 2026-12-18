"use client";

import { createClient, type Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { notify, setOnWrite } from "./store";

// 정적 사이트라 키는 빌드할 때 들어간다. 로그인은 기본(implicit) 흐름: 메일 앱이 다른 브라우저로 링크를 열어도 로그인된다
// 없으면 저장 기능을 숨기고 브라우저에만 둔다.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** 화면 분기용. 서버 렌더와 브라우저가 같은 값을 본다 (supabase 객체는 브라우저에만 있다) */
export const enabled = Boolean(url && anon);
export const supabase =
  enabled && typeof window !== "undefined" ? createClient(url!, anon!) : null;

const KEYS = { form: "dday:plan", trip: "dday:trip" } as const;
const DIRTY = "dday:dirty"; // 로그인 중 고쳤는데 아직 못 올린 게 있다

type Pair = { form: unknown; trip: unknown };
const has = (p: Pair | null) => Boolean(p && (p.form || p.trip));

/** 로그인 직후(또는 로그인 상태로 페이지를 연 직후) 어느 쪽에 맞출지 */
export function decide(local: Pair, remote: Pair | null, dirty: boolean): "push" | "pull" | "none" {
  if (dirty && has(local)) return "push";
  if (has(remote)) return "pull";
  return has(local) ? "push" : "none";
}

export type Account = { email: string | null; state: "idle" | "saving" | "saved" | "error" };
let account: Account = { email: null, state: "idle" };
const subs = new Set<() => void>();
const set = (a: Partial<Account>) => {
  account = { ...account, ...a };
  subs.forEach((s) => s());
};
const OFF: Account = { email: null, state: "idle" };
export const useAccount = () =>
  useSyncExternalStore(
    (cb) => (subs.add(cb), () => subs.delete(cb)),
    () => account,
    () => OFF,
  );

const readLocal = (): Pair => ({ form: localStorage.getItem(KEYS.form), trip: localStorage.getItem(KEYS.trip) });
const parse = (raw: unknown) => (typeof raw === "string" ? JSON.parse(raw) : null);

let uid: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

async function push() {
  if (!supabase || !uid) return;
  set({ state: "saving" });
  const l = readLocal();
  const { error } = await supabase
    .from("plans")
    .upsert({ user_id: uid, form: parse(l.form), trip: parse(l.trip), updated_at: new Date().toISOString() });
  if (error) return set({ state: "error" });
  localStorage.removeItem(DIRTY);
  set({ state: "saved" });
}

function schedulePush() {
  localStorage.setItem(DIRTY, "1");
  clearTimeout(timer);
  timer = setTimeout(push, 800);
}

async function start(session: Session) {
  if (!supabase || uid === session.user.id) return;
  uid = session.user.id;
  // 서버 응답을 기다리는 사이에 고친 것도 dirty로 남겨 pull에 덮이지 않게 먼저 건다
  setOnWrite(schedulePush);
  set({ email: session.user.email ?? null, state: "saving" });
  const { data, error } = await supabase.from("plans").select("form, trip").eq("user_id", uid).maybeSingle();
  if (error) return set({ state: "error" });
  const act = decide(readLocal(), data, localStorage.getItem(DIRTY) === "1");
  if (act === "pull" && data) {
    for (const k of ["form", "trip"] as const) {
      if (data[k] == null) localStorage.removeItem(KEYS[k]);
      else localStorage.setItem(KEYS[k], JSON.stringify(data[k]));
    }
    notify();
  }
  if (act === "push") await push();
  else set({ state: "saved" });
}

function stop() {
  uid = null;
  clearTimeout(timer);
  setOnWrite(null);
  // 같은 브라우저를 다른 사람이 쓸 수 있으니 돈 정보를 남기지 않는다
  for (const k of [KEYS.form, KEYS.trip, DIRTY]) localStorage.removeItem(k);
  notify();
  set(OFF);
}

if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    // 콜백 안에서 supabase를 바로 부르면 잠금이 걸린다 → 다음 틱으로 미룬다
    if (session) setTimeout(() => start(session), 0);
    else if (event === "SIGNED_OUT") setTimeout(stop, 0);
  });
}

export const signOut = () => supabase?.auth.signOut();
