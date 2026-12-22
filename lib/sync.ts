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

// 로그인하면 서버가 기준이다. localStorage는 화면이 읽는 사본일 뿐:
// 로그인할 때 서버 것으로 채우고(서버가 비었으면 가입 전 입력을 한 번 올린다), 고칠 때마다 통째로 올린다.
// ponytail: 오프라인 수정·두 기기 동시 수정은 맞추지 않는다(나중에 올린 쪽이 이긴다). 필요해지면 updated_at을 비교한다.
const FORM = "dday:plan";
const TRIP = "dday:trip";
const OWNER = "dday:owner"; // 이 브라우저의 사본이 어느 계정 것인지 (가입 전 입력은 주인 없음)

export type Account = { email: string | null; state: "idle" | "saving" | "saved" | "error" };
const OFF: Account = { email: null, state: "idle" };
let account = OFF;
const subs = new Set<() => void>();
const set = (a: Partial<Account>) => {
  account = { ...account, ...a };
  subs.forEach((s) => s());
};
export const useAccount = () =>
  useSyncExternalStore(
    (cb) => (subs.add(cb), () => subs.delete(cb)),
    () => account,
    () => OFF,
  );

const read = (k: string) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null");
  } catch {
    return null;
  }
};
const put = (k: string, v: unknown) => (v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)));
const clear = () => [FORM, TRIP, OWNER].forEach((k) => localStorage.removeItem(k));

let uid: string | null = null;
let ready = false; // 서버와 맞춘 뒤에만 올린다
let failed = false; // 이 탭에서 처음 받기가 실패했다: 그사이 고친 걸 다음 받기가 덮지 않게 올린다
let timer: ReturnType<typeof setTimeout> | undefined;
let queue = Promise.resolve(); // 올리기는 한 줄로 세운다: 늦게 출발한 옛 내용이 새 내용을 덮지 않게

function push() {
  const me = uid;
  if (!supabase || !me || !ready) return queue;
  set({ state: "saving" });
  return (queue = queue.then(async () => {
    // 그사이 로그아웃(이 탭이든 다른 탭이든): 비워진 사본을 올리면 서버 계획이 지워진다
    if (uid !== me || localStorage.getItem(OWNER) !== me) return;
    const { error } = await supabase
      .from("plans")
      .upsert({ user_id: me, form: read(FORM), trip: read(TRIP), updated_at: new Date().toISOString() });
    set({ state: error ? "error" : "saved" });
  }));
}

const schedule = () => {
  clearTimeout(timer);
  timer = setTimeout(push, 500);
};

async function start(session: Session) {
  const me = session.user.id;
  if (!supabase || uid === me) return;
  // 앞 계정의 예약된 올리기를 끊는다 (로그아웃 없이 계정이 바뀌는 경우)
  clearTimeout(timer);
  setOnWrite(null);
  ready = false;
  uid = me;
  try {
    const owner = localStorage.getItem(OWNER);
    if (owner && owner !== me) clear(); // 다른 계정의 사본을 새 계정으로 옮기지 않는다
    set({ email: session.user.email ?? null, state: "saving" });
    const { data, error } = await supabase.from("plans").select("form, trip").eq("user_id", me).maybeSingle();
    if (uid !== me) return; // 기다리는 사이 로그아웃
    if (error) throw error;
    const onServer = Boolean(data?.form || data?.trip);
    // 받기 실패 뒤라도 이 브라우저가 비어 있으면 받는다 (빈 사본을 올리면 서버 계획이 지워진다)
    const pull = onServer && !(failed && (read(FORM) || read(TRIP)));
    if (pull) {
      put(FORM, data!.form);
      put(TRIP, data!.trip);
      notify();
    }
    localStorage.setItem(OWNER, me);
    ready = true;
    failed = false;
    setOnWrite(schedule);
    if (pull) set({ state: "saved" });
    else await push(); // 가입할 때 옮기기, 또는 받기 실패 뒤 고친 것 올리기
  } catch {
    if (uid === me) uid = null; // 새로고침이나 다음 인증 이벤트 때 다시 받는다
    failed = true;
    set({ state: "error" });
  }
}

function stop() {
  uid = null;
  ready = false;
  clearTimeout(timer);
  setOnWrite(null);
  clear(); // 서버에 있는 걸 브라우저에 남기지 않는다 (같은 브라우저를 다른 사람이 쓸 수 있다)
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

/** 만료되거나 이미 쓴 로그인 링크로 돌아왔을 때 */
export const linkFailed = () => typeof window !== "undefined" && /error_code=/.test(location.hash);

/** 로그아웃: 남은 수정을 먼저 올리고, 실패했으면 물어본다 */
export async function signOut() {
  if (!supabase) return;
  clearTimeout(timer);
  await push();
  if (account.state === "error" && !confirm("마지막 수정을 저장하지 못했어요. 로그아웃하면 그 수정은 사라져요. 계속할까요?")) return;
  await supabase.auth.signOut(); // SIGNED_OUT → stop
}
