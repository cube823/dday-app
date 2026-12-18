"use client";

import Link from "next/link";
import { useState } from "react";
import { enabled, supabase, useAccount } from "@/lib/sync";

export default function Login() {
  const a = useAccount();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/plan` },
    });
    setBusy(false);
    if (error) setError(error.status === 429 ? "메일을 너무 자주 보냈어요. 잠시 뒤에 다시 해 주세요." : "메일을 보내지 못했어요. 주소를 확인해 주세요.");
    else setSent(true);
  }

  return (
    <main className="wrap narrow">
      <header className="top">
        <Link href="/plan" className="tag mono back">← 내 계획</Link>
      </header>
      <h1>계획 저장하기</h1>
      {!enabled ? (
        <p className="lede">지금은 저장 기능을 쓸 수 없어요. 입력은 이 브라우저에 그대로 남아 있어요.</p>
      ) : a.email ? (
        <p className="lede">
          {a.email}로 로그인했어요. <Link href="/plan" className="inline">내 계획으로 가기</Link>
        </p>
      ) : sent ? (
        <p className="lede" role="status">
          {email}로 로그인 링크를 보냈어요. 메일의 링크를 열면 로그인돼요. 지금까지 입력한 계획을 옮기려면 <b>이 브라우저에서</b> 열어 주세요.
        </p>
      ) : (
        <>
          <p className="lede">
            이메일로 받은 링크를 열면 로그인돼요. 비밀번호는 없어요. 지금까지 이 브라우저에 입력한 계획은 처음 로그인할 때 계정으로 옮겨요.
          </p>
          <form onSubmit={submit} className="login">
            <label htmlFor="email">이메일</label>
            <div className="input">
              <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {error && <p className="privacy" role="alert">{error}</p>}
            <button type="submit" className="cta" disabled={busy}>
              {busy ? "보내는 중…" : "로그인 링크 받기"}
            </button>
          </form>
        </>
      )}
    </main>
  );
}
