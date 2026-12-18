"use client";

import { useMemo } from "react";
import { dateKo, dDay, manwon, months } from "@/lib/calc/format";
import { fundsAt, recommendQuitDate, runwayMonths, type Plan } from "@/lib/calc/runway";
import { isDate, parseForm, toPlan, type Form } from "@/lib/form";
import { useStored, useToday, write } from "@/lib/store";
import { newTrip, parseTrip } from "@/lib/quests/progress";
import { useRouter } from "next/navigation";
import { AccountBar, PrivacyNote } from "./account";
import { Flip } from "./flip";

const TARGETS = [6, 12, 18, 24];

export default function Calculator() {
  const form = useStored("dday:plan", parseForm);
  const today = useToday();

  const save = (patch: Partial<Form>) => write("dday:plan", { ...form, ...patch });
  const router = useRouter();
  // 이미 계획이 있으면 퇴사일만 바꾸고 체크·퀘스트·XP는 그대로 둔다.
  const plan = (date: string) => {
    const trip = parseTrip(localStorage.getItem("dday:trip"));
    write("dday:trip", trip ? { ...trip, quitDate: date } : newTrip(date, today ?? date));
    router.push("/plan");
  };

  const result = useMemo(() => {
    if (!today) return null;
    const p = toPlan(form, today);
    const now = fundsAt(p, today, 0);
    return {
      p,
      now,
      nowMonths: runwayMonths(now.total, p.expense, p.postIncome),
      rec: recommendQuitDate(p, today),
    };
  }, [form, today]);

  return (
    <main className="wrap">
      <header className="top">
        <span className="tag mono">DEPARTURES · 퇴사 출발 안내</span>
        <span className="right">
          <AccountBar />
          <span className="tag-mute mono">{today ? dateKo(today) : " "}</span>
        </span>
      </header>

      <h1>언제 나갈 수 있을까</h1>
      <p className="lede">
        모은 돈과 월급, 지출을 넣으면 지금 나갔을 때 버틸 수 있는 기간과, 원하는 만큼 버티려면 언제까지 다녀야
        하는지 계산해요.
      </p>

      <div className="grid">
        <section className="panel" aria-labelledby="in-title">
          <h2 id="in-title" className="panel-title mono">탑승객 정보</h2>
          <Money id="savings" label="지금 모아 둔 돈" value={form.savings} onChange={(v) => save({ savings: v })} />
          <Money id="netMonthly" label="월 실수령액" hint="세금·보험료를 떼고 통장에 들어오는 돈" value={form.netMonthly} onChange={(v) => save({ netMonthly: v })} />
          <Money id="expense" label="월 지출" hint="퇴사 뒤에도 매달 나갈 돈 (월세·보험·생활비)" value={form.expense} onChange={(v) => save({ expense: v })} />
          <Money id="annualGross" label="연봉 (세전)" hint="퇴직금 계산에만 써요" value={form.annualGross} onChange={(v) => save({ annualGross: v })} />
          <div className="field">
            <label htmlFor="hireDate">입사일</label>
            <div className="input">
              <input id="hireDate" type="date" value={form.hireDate} max={today ?? undefined} onChange={(e) => save({ hireDate: e.target.value })} />
            </div>
          </div>
          <Money id="postIncome" label="퇴사 후 월 수입" hint="프리랜스·부업 등 예상 수입. 없으면 0" value={form.postIncome} onChange={(v) => save({ postIncome: v })} />
          <PrivacyNote />
        </section>

        <section className="board" aria-live="polite" aria-labelledby="out-title">
          <h2 id="out-title" className="panel-title mono">출발 안내</h2>
          {!result ? (
            <p className="sub">계산 중…</p>
          ) : (
            <Result {...result} today={today!} hasHire={isDate(form.hireDate)} target={form.targetMonths} onTarget={(t) => save({ targetMonths: t })} onPlan={plan} />
          )}
        </section>
      </div>
    </main>
  );
}

function Money(props: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label htmlFor={props.id}>{props.label}</label>
      <div className="input">
        <input
          id={props.id}
          inputMode="numeric"
          autoComplete="off"
          value={props.value}
          onChange={(e) => props.onChange(e.target.value.replace(/[^\d]/g, "").slice(0, 7))}
          aria-describedby={props.hint ? `${props.id}-hint` : undefined}
        />
        <span>만원</span>
      </div>
      {props.hint && <small id={`${props.id}-hint`}>{props.hint}</small>}
    </div>
  );
}

type ResultProps = {
  p: Plan;
  now: ReturnType<typeof fundsAt>;
  nowMonths: number;
  rec: ReturnType<typeof recommendQuitDate>;
  today: string;
  hasHire: boolean;
  target: number;
  onTarget: (t: number) => void;
  onPlan: (date: string) => void;
};

function Result({ p, now, nowMonths, rec, today, hasHire, target, onTarget, onPlan }: ResultProps) {
  const burn = p.expense - p.postIncome;
  const endless = burn <= 0;

  return (
    <>
      <div>
        <p className="row-label">지금 나가면</p>
        <div className="flip">
          <Flip text={months(nowMonths)} />
          <span className="unit">{endless ? "" : "개월"}</span>
        </div>
        <p className="sr-only">지금 나가면 {endless ? "줄지 않아요" : `${nowMonths}개월 버틸 수 있어요`}</p>
        <p className="sub">
          {endless
            ? "퇴사 후 수입이 지출보다 많아서 모은 돈이 줄지 않아요."
            : `자금 ${manwon(now.total)} ÷ 매달 ${manwon(burn)}씩 줄어요.`}
          {!hasHire
            ? " 입사일을 넣으면 퇴직금도 더해요."
            : now.severance === 0 && " 근속 1년이 안 돼 퇴직금은 0원으로 계산했어요."}
        </p>
      </div>

      <div className="targets" role="group" aria-label="원하는 런웨이">
        원하는 런웨이
        {TARGETS.map((t) => (
          <button key={t} type="button" className="chip mono" aria-pressed={t === target} onClick={() => onTarget(t)}>
            {t}개월
          </button>
        ))}
        <label className="custom">
          <span className="sr-only">직접 입력 (개월)</span>
          <input
            className="chip mono"
            inputMode="numeric"
            placeholder="직접"
            value={TARGETS.includes(target) ? "" : String(target)}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/[^\d]/g, ""));
              if (n >= 1 && n <= 120) onTarget(n);
            }}
          />
          개월
        </label>
      </div>

      {endless ? null : rec ? (
        <div className="ticket">
          <div className="ticket-main">
            <small className="mono">BOARDING PASS · 출발 가능일</small>
            <span className="ticket-date mono">{dateKo(rec.date)}</span>
            <p>
              {rec.months === 0
                ? `오늘 나가도 ${target}개월 버틸 수 있어요.`
                : `${rec.months}개월 더 다니면 ${target}개월 버틸 수 있어요.`}
            </p>
            <p>그때 자금 {manwon(rec.total)}</p>
          </div>
          <div className="ticket-stub">
            <small className="mono">GATE</small>
            <span className="ticket-dday mono">{dDay(today, rec.date)}</span>
          </div>
        </div>
      ) : (
        <p className="warn">
          10년 안에는 {target}개월을 모으기 어려워요.{" "}
          {p.netMonthly < p.expense
            ? `지금은 매달 ${manwon(p.expense - p.netMonthly)}씩 모자라요. `
            : `매달 ${manwon(p.netMonthly - p.expense)}씩 모여요. `}
          월 지출을 줄이거나 퇴사 후 수입을 넣어 보세요.
        </p>
      )}

      <details>
        <summary>계산 내역 보기</summary>
        <table className="calc mono">
          <tbody>
            <tr><th>모아 둔 돈</th><td>{manwon(p.savings)}</td></tr>
            {rec && rec.months > 0 && (
              <tr><th>{rec.months}개월 더 모을 돈 (실수령 − 지출)</th><td>{manwon(rec.saved)}</td></tr>
            )}
            <tr><th>퇴직금 {rec && rec.months > 0 ? `(${dateKo(rec.date)} 퇴사 시)` : "(오늘 퇴사 시)"}</th><td>{manwon(rec && rec.months > 0 ? rec.severance : now.severance)}</td></tr>
            <tr className="sum"><th>자금</th><td>{manwon(rec && rec.months > 0 ? rec.total : now.total)}</td></tr>
            <tr><th>매달 줄어드는 돈 (지출 − 퇴사 후 수입)</th><td>{endless ? "0만 원" : manwon(burn)}</td></tr>
          </tbody>
        </table>
      </details>

      <p className="note">
        참고용 계산이에요. 퇴직금은 법정 공식(1일 평균임금 × 30일 × 근속일수 ÷ 365, 평균임금은 퇴직 전 3개월 임금
        기준)으로 셌고, 상여·연차수당·퇴직연금(DC)은 넣지 않았어요. 근거:{" "}
        <a href="https://www.law.go.kr/법령/근로자퇴직급여보장법" target="_blank" rel="noreferrer">근로자퇴직급여 보장법 제8조</a>,{" "}
        <a href="https://www.law.go.kr/법령/근로기준법" target="_blank" rel="noreferrer">근로기준법 제2조</a>. 실업급여는 스스로
        그만두면 원칙적으로 받을 수 없어 넣지 않았어요.
      </p>

      <button className="cta" type="button" disabled={!rec && !endless} onClick={() => onPlan(rec?.date ?? today)}>
        {rec || endless ? "이 날짜로 퇴사 계획 세우기 →" : "목표에 닿는 날짜가 없어요"}
      </button>
    </>
  );
}
