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
const OWNER = "dday:owner"; // 이 브라우저의 계획이 어느 계정 것인지 (가입 전 입력은 주인 없음)
const clearLocal = () => [KEYS.form, KEYS.trip, DIRTY, OWNER].forEach((k) => localStorage.removeItem(k));

let uid: string | null = null;
let ready = false; // 서버와 한 번 맞춘 뒤에만 올린다 (맞추기 전에 올리면 낡은 사본이 서버를 덮는다)
let rev = 0; // 고칠 때마다 +1. 올리는 동안 또 고쳤으면 dirty를 지우지 않는다
let busy = false;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;

async function push() {
  if (!supabase || !uid || !ready) return;
  if (busy) return void (again = true);
  busy = true;
  const me = uid;
  const r = rev;
  set({ state: "saving" });
  try {
    const l = readLocal();
    const { error } = await supabase
      .from("plans")
      .upsert({ user_id: me, form: parse(l.form), trip: parse(l.trip), updated_at: new Date().toISOString() });
    if (error) throw error;
    if (uid === me && rev === r) localStorage.removeItem(DIRTY);
    set({ state: "saved" });
  } catch {
    set({ state: "error" });
  } finally {
    busy = false;
    if (again) {
      again = false;
      void push();
    }
  }
}

function schedulePush() {
  rev++;
  localStorage.setItem(DIRTY, "1");
  clearTimeout(timer);
  timer = setTimeout(push, 800);
}

async function start(session: Session) {
  if (!supabase || uid === session.user.id) return;
  const me = session.user.id;
  // 다른 계정의 계획이 남아 있으면 새 계정으로 옮기지 않는다
  const owner = localStorage.getItem(OWNER);
  if ((uid && uid !== me) || (owner && owner !== me)) {
    clearLocal();
    notify();
  }
  uid = me;
  ready = false;
  // 서버 응답을 기다리는 사이에 고친 것도 dirty로 남겨 pull에 덮이지 않게 먼저 건다
  setOnWrite(schedulePush);
  set({ email: session.user.email ?? null, state: "saving" });
  const { data, error } = await supabase.from("plans").select("form, trip").eq("user_id", me).maybeSingle();
  if (uid !== me) return; // 기다리는 사이 로그아웃·계정 전환
  if (error) {
    uid = null; // 다음 인증 이벤트나 새로고침 때 다시 맞춘다. 그동안 고친 건 dirty로 남는다
    return set({ state: "error" });
  }
  const act = decide(readLocal(), data, localStorage.getItem(DIRTY) === "1");
  if (act === "pull" && data) {
    for (const k of ["form", "trip"] as const) {
      if (data[k] == null) localStorage.removeItem(KEYS[k]);
      else localStorage.setItem(KEYS[k], JSON.stringify(data[k]));
    }
    notify();
  }
  localStorage.setItem(OWNER, me);
  ready = true;
  if (act === "push" || localStorage.getItem(DIRTY) === "1") await push();
  else set({ state: "saved" });
}

function stop(wipe: boolean) {
  uid = null;
  ready = false;
  clearTimeout(timer);
  setOnWrite(null);
  // 같은 브라우저를 다른 사람이 쓸 수 있으니 돈 정보를 남기지 않는다. 단 못 올린 수정이 있으면 남긴다
  if (wipe && localStorage.getItem(DIRTY) !== "1") clearLocal();
  notify();
  set(OFF);
}

if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    // 콜백 안에서 supabase를 바로 부르면 잠금이 걸린다 → 다음 틱으로 미룬다
    if (session) setTimeout(() => start(session), 0);
    else if (event === "SIGNED_OUT") setTimeout(() => stop(false), 0);
  });
}

/** 만료되거나 이미 쓴 로그인 링크로 돌아왔을 때 */
export const linkFailed = () => typeof window !== "undefined" && /error_code=/.test(location.hash);

/** 직접 로그아웃: 못 올린 수정을 먼저 올리고, 그래도 남으면 물어본다 */
export async function signOut() {
  if (!supabase) return;
  clearTimeout(timer);
  if (localStorage.getItem(DIRTY) === "1") await push();
  if (localStorage.getItem(DIRTY) === "1" && !confirm("아직 저장되지 않은 수정이 있어요. 로그아웃하면 이 브라우저에서 지워져요. 계속할까요?")) return;
  localStorage.removeItem(DIRTY);
  stop(true);
  await supabase.auth.signOut();
}
