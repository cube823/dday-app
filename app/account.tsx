"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { enabled, linkFailed, signOut, useAccount } from "@/lib/sync";

const noop = () => () => {};

const STATE = { idle: "", saving: "저장 중…", saved: "저장됨", error: "저장 실패" } as const;

/** 헤더 오른쪽: 로그인 전엔 저장 링크, 로그인 뒤엔 계정과 저장 상태 */
export function AccountBar() {
  const a = useAccount();
  const expired = useSyncExternalStore(noop, linkFailed, () => false);
  if (!enabled) return null;
  if (!a.email)
    return (
      <Link href="/login" className="tag mono back">
        {expired ? "로그인 링크가 만료됐어요 · 다시 받기" : "계획 저장하기"}
      </Link>
    );
  return (
    <span className="account tag-mute mono">
      <span aria-live="polite">{STATE[a.state]}</span>
      <button type="button" className="linkish" onClick={() => signOut()}>
        로그아웃
      </button>
    </span>
  );
}

export function PrivacyNote() {
  const a = useAccount();
  return (
    <p className="privacy">
      {a.email
        ? "로그인 중이라 입력이 내 계정에도 저장돼요. 로그아웃하면 이 브라우저에서는 지워져요."
        : "입력은 이 브라우저에만 저장돼요. 저장하기 전에는 서버로 보내지 않아요."}
    </p>
  );
}
