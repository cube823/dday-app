"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { fundsOn, runwayMonths } from "@/lib/calc/runway";
import { dateKo, dDay, manwon } from "@/lib/calc/format";
import { parseForm, toPlan } from "@/lib/form";
import { PURPOSES, type PurposeId } from "@/lib/quests/catalog";
import {
  addQuest,
  complete,
  DIFFICULTY_LABEL,
  levelFromXp,
  newTrip,
  nextLevelAt,
  parseTrip,
  shownStreak,
  switchPurpose,
  toggleStep,
  XP,
  type Difficulty,
  type Trip,
} from "@/lib/quests/progress";
import { PROCEDURES } from "@/lib/timeline/procedures";
import { buildTimeline, type Urgency } from "@/lib/timeline/timeline";
import { useStored, useToday, write } from "@/lib/store";
import { AccountBar } from "../account";
import { Flip } from "../flip";

const TRIP = "dday:trip";
const BADGE: Partial<Record<Urgency, string>> = { danger: "위험", urgent: "급박", warning: "주의" };

export default function PlanView() {
  const today = useToday();
  const stored = useStored(TRIP, parseTrip);
  const form = useStored("dday:plan", parseForm);
  const [tab, setTab] = useState<"steps" | "quests">("steps");

  if (!today) return <main className="wrap"><p className="sub">불러오는 중…</p></main>;
  const trip = stored ?? newTrip(null, today);
  const save = (t: Trip) => write(TRIP, t);

  return (
    <main className="wrap">
      <header className="top">
        <Link href="/" className="tag mono back">← 계산기</Link>
        <span className="right">
          <AccountBar />
          <span className="tag-mute mono">{dateKo(today)}</span>
        </span>
      </header>

      <Hero trip={trip} today={today} form={form} save={save} />

      <div className="tabs" role="tablist" aria-label="퇴사 계획">
        <button role="tab" id="tab-steps" aria-selected={tab === "steps"} aria-controls="panel-steps" onClick={() => setTab("steps")}>
          탑승 수속 <span className="mono">· 절차</span>
        </button>
        <button role="tab" id="tab-quests" aria-selected={tab === "quests"} aria-controls="panel-quests" onClick={() => setTab("quests")}>
          준비 퀘스트 <span className="mono">· Lv.{levelFromXp(trip.xp)}</span>
        </button>
      </div>

      {tab === "steps" ? (
        <section id="panel-steps" role="tabpanel" aria-labelledby="tab-steps">
          <Steps trip={trip} today={today} save={save} />
        </section>
      ) : (
        <section id="panel-quests" role="tabpanel" aria-labelledby="tab-quests">
          <Quests trip={trip} today={today} save={save} />
        </section>
      )}
    </main>
  );
}

function Hero({ trip, today, form, save }: { trip: Trip; today: string; form: ReturnType<typeof parseForm>; save: (t: Trip) => void }) {
  const p = toPlan(form, today);
  const f = fundsOn(p, today, trip.quitDate);
  const m = runwayMonths(f.total, p.expense, p.postIncome);
  const d = dDay(today, trip.quitDate);

  return (
    <section className="hero board" aria-label="내 출발 정보">
      <div className="hero-row">
        <div>
          <p className="row-label">출발까지</p>
          <div className="flip">
            <Flip text={d} />
          </div>
          <p className="sr-only">퇴사일까지 {d}</p>
        </div>
        <div className="hero-side">
          <div className="field">
            <label htmlFor="quitDate">출발일 (마지막 근무일)</label>
            <div className="input">
              <input
                id="quitDate"
                type="date"
                value={trip.quitDate}
                min={today}
                onChange={(e) => /^(19|20)\d{2}-\d{2}-\d{2}$/.test(e.target.value) && save({ ...trip, quitDate: e.target.value })}
              />
            </div>
          </div>
          <div className="targets" role="group" aria-label="목적지 (퇴사 목적)">
            목적지
            {PURPOSES.map((x) => (
              <button
                key={x.id}
                type="button"
                className="chip"
                aria-pressed={trip.purpose === x.id}
                onClick={() => trip.purpose !== x.id && save(switchPurpose(trip, x.id as PurposeId))}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="sub">
        {m === Infinity
          ? "퇴사 후 수입이 지출보다 많아서 모은 돈이 줄지 않아요."
          : `이날 나가면 자금 ${manwon(f.total)}, ${m}개월 버틸 수 있어요.`}{" "}
        <Link href="/" className="inline">계산기에서 바꾸기</Link>
      </p>
    </section>
  );
}

function Steps({ trip, today, save }: { trip: Trip; today: string; save: (t: Trip) => void }) {
  const items = useMemo(() => buildTimeline(trip.quitDate, today, trip.done, PROCEDURES), [trip.quitDate, trip.done, today]);
  const left = items.filter((i) => i.id !== "quit" && i.urgency !== "done").length;

  return (
    <>
      <p className="sub">
        남은 수속 {left}개. 날짜는 출발일을 기준으로 계산하고, 주말에 걸리면 퇴사 전 일은 금요일로, 퇴사 뒤 기한은
        월요일로 옮겼어요. 공휴일은 반영하지 않았어요.
      </p>
      <ol className="steps">
        {items.map((i) =>
          i.id === "quit" ? (
            <li key={i.id} className="step quit">
              <span className="step-date mono">{dateKo(i.due)}</span>
              <div className="step-body">
                <strong>✈ {i.title}</strong>
                <p>{i.what}</p>
              </div>
              <span className="step-dday mono">{i.dDay}</span>
            </li>
          ) : (
            <li key={i.id} className={`step u-${i.urgency}`}>
              <span className="step-date mono">
                {dateKo(i.due)} · {i.flex ? "권장 시점" : "법정 기한"}
              </span>
              <div className="step-body">
                <label className="step-title">
                  <input type="checkbox" checked={i.urgency === "done"} onChange={() => save(toggleStep(trip, i.id, today))} />
                  <strong>{i.title}</strong>
                  {BADGE[i.urgency] && <span className={`badge b-${i.urgency}`}>{BADGE[i.urgency]}</span>}
                </label>
                <p>{i.what}</p>
                {i.source && (
                  <a href={i.source.url} target="_blank" rel="noreferrer" className="src">
                    근거: {i.source.label} ↗
                  </a>
                )}
              </div>
              <span className="step-dday mono">{i.dDay}</span>
            </li>
          ),
        )}
      </ol>
      <p className="note">근거는 {PROCEDURES[0]?.checked} 기준 법령·기관 안내예요. 참고용 안내예요. 회사 규정이나 개인 사정에 따라 다를 수 있으니 근거 링크를 꼭 확인하세요.</p>
    </>
  );
}

function Quests({ trip, today, save }: { trip: Trip; today: string; save: (t: Trip) => void }) {
  const [title, setTitle] = useState("");
  const [diff, setDiff] = useState<Difficulty>("normal");
  const [toast, setToast] = useState<string | null>(null);
  const level = levelFromXp(trip.xp);
  const from = level === 1 ? 0 : nextLevelAt(level - 1);
  const to = nextLevelAt(level);
  const pct = Math.round(((trip.xp - from) / (to - from)) * 100);
  const open = trip.quests.filter((q) => !q.doneAt);
  const done = trip.quests.filter((q) => q.doneAt);

  const finish = (id: string) => {
    const next = complete(trip, id, today);
    if (next === trip) return;
    const gained = next.xp - trip.xp;
    const up = levelFromXp(next.xp) > level;
    setToast(up ? `레벨 업! Lv.${levelFromXp(next.xp)} · +${gained} XP` : `+${gained} XP`);
    save(next);
  };

  return (
    <>
      <div className="stats">
        <div>
          <span className="stat-big mono">Lv.{level}</span>
          <div className="xpbar" role="progressbar" aria-valuemin={from} aria-valuemax={to} aria-valuenow={trip.xp} aria-label="다음 레벨까지 경험치">
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className="sub mono">{trip.xp} / {to} XP</span>
        </div>
        <div className="stat-side">
          <span className="stat-big mono">{shownStreak(trip.streak, trip.lastActive, today)}</span>
          <span className="sub">일 연속</span>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{toast}</p>
      {toast && <p className="toast mono" aria-hidden="true">{toast}</p>}

      <ul className="quests">
        {open.map((q) => (
          <li key={q.id} className="quest">
            <div>
              <strong>{q.title}</strong>
              <span className="sub mono">{DIFFICULTY_LABEL[q.difficulty]} · +{XP[q.difficulty]} XP</span>
            </div>
            <button type="button" className="chip" onClick={() => finish(q.id)}>완료</button>
          </li>
        ))}
        {open.length === 0 && <li className="sub">모든 퀘스트를 끝냈어요. 새 퀘스트를 추가해 보세요.</li>}
      </ul>

      <form
        className="add"
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (!t) return;
          save(addQuest(trip, `custom-${Date.now()}`, t, diff));
          setTitle("");
        }}
      >
        <label className="sr-only" htmlFor="q-title">새 퀘스트</label>
        <div className="input">
          <input id="q-title" placeholder="새 퀘스트 (예: 노트북 정리)" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <label className="sr-only" htmlFor="q-diff">난이도</label>
        <select id="q-diff" className="chip" value={diff} onChange={(e) => setDiff(e.target.value as Difficulty)}>
          {(Object.keys(XP) as Difficulty[]).map((d) => (
            <option key={d} value={d}>{DIFFICULTY_LABEL[d]} +{XP[d]}</option>
          ))}
        </select>
        <button type="submit" className="chip">추가</button>
      </form>

      {done.length > 0 && (
        <details>
          <summary>끝낸 퀘스트 {done.length}개</summary>
          <ul className="quests done">
            {done.map((q) => (
              <li key={q.id} className="quest">
                <div>
                  <strong>{q.title}</strong>
                  <span className="sub mono">{q.doneAt} · +{XP[q.difficulty]} XP</span>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
