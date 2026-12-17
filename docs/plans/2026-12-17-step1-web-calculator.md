# 1단계: Next.js 전환 + 런웨이 계산기 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Electron 앱을 Next.js 웹앱으로 바꾸고, 가입 없이 쓰는 런웨이 계산기(첫 화면)를 배포 가능한 상태로 만든다.

**Architecture:** 계산은 `lib/calc/`의 순수 함수(원 단위 정수, 날짜는 `YYYY-MM-DD` 문자열 + UTC)로 두고 Vitest로 검증한다. 화면은 `app/page.tsx` 한 장의 클라이언트 컴포넌트가 입력을 `localStorage`에 두고 결과를 즉시 다시 계산한다. 서버로 보내는 데이터는 없다.

**Tech Stack:** Next.js 16 (App Router, `output` 기본), React 19, TypeScript, Tailwind 4, Vitest, next/font(IBM Plex Sans KR, IBM Plex Mono).

설계: `docs/plans/2026-12-17-web-service-design.md`

---

## 입력과 공식 (확정)

입력(화면은 만원 단위, 내부는 원):

| 키 | 화면 이름 | 용도 |
|---|---|---|
| `savings` | 지금 모아 둔 돈 | 시작 자금 |
| `netMonthly` | 월 실수령액 | 다니는 동안 저축 = 실수령 − 지출 |
| `expense` | 월 지출 | 퇴사 후 소진 |
| `annualGross` | 연봉(세전) | 퇴직금 평균임금 |
| `hireDate` | 입사일 | 근속일수 |
| `postIncome` | 퇴사 후 월 수입 | 소진 속도에서 뺀다 (기본 0) |
| `targetMonths` | 원하는 런웨이 | 추천 퇴사일 (기본 12) |

퇴직금 (근로자퇴직급여 보장법 제8조, 근로기준법 제2조 평균임금):
- 퇴직일 = 마지막 근무일 다음 날(`quitDate`). 근속일수 = `quitDate − hireDate`.
- 근속일수 < 365 → 0.
- 평균임금(1일) = 퇴직일 이전 3개월 임금 총액 ÷ 그 3개월 달력 일수. 임금 총액 = `annualGross / 12 × 3`.
- 퇴직금 = 평균임금 × 30 × 근속일수 ÷ 365, 원 단위 내림.
- 한계(화면에 표시): 상여·연차수당 가산, 주 15시간 미만, 퇴직연금(DC)은 반영 안 함 → "참고용".

런웨이:
- 소진액 = `expense − postIncome`. 0 이하 → 무한(`Infinity`).
- 개월 = 자금 ÷ 소진액, 소수 첫째 자리.

추천 퇴사일:
- k = 0..120개월: `date = addMonths(today, k)`, 자금 = `savings + k × (netMonthly − expense) + severance(hireDate, date)`.
- 런웨이(자금) ≥ `targetMonths`인 첫 date. 없으면 `null`(사유: 저축이 0 이하 / 10년 안에 불가).

---

### Task 1: Electron·Vite 걷어내고 Next.js 뼈대

**Files:**
- Delete: `electron/`, `src/`, `index.html`, `vite.config.ts`, `postcss.config.cjs`, `tailwind.config.cjs`, `tsconfig.electron.json`, `tsconfig.node.json`, `tsconfig.json`, `package.json`, `package-lock.json`, `supabase/schema.sql`(3단계에서 새로 씀), `.omc/`
- Create: create-next-app 산출물(`app/`, `public/`, `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`)

**Step 1:** 스크래치에서 생성
```bash
cd $SCRATCH && npx create-next-app@16 dday-web --ts --tailwind --app --eslint --no-src-dir --import-alias "@/*" --use-npm --yes --skip-install
```
**Step 2:** 기존 파일 삭제 후 `dday-web/` 내용(`.git`·`node_modules` 제외)을 워크트리로 복사. `package.json` name을 `dday-app`으로.
**Step 3:** `npm install && npm i -D vitest` 후 `package.json` scripts에 `"test": "vitest run"`.
**Step 4:** `npm run build` → 성공 확인.
**Step 5:** 커밋 `chore: Electron 앱을 Next.js 웹앱 뼈대로 교체 (이전 버전은 v1-electron 태그)`

### Task 2: 날짜 유틸

**Files:** Create `lib/calc/date.ts`, Test `lib/calc/date.test.ts`

**Step 1: 실패하는 테스트**
```ts
import { describe, expect, it } from "vitest";
import { addMonths, daysBetween } from "./date";

describe("addMonths", () => {
  it("월을 더한다", () => expect(addMonths("2026-01-15", 2)).toBe("2026-03-15"));
  it("말일을 넘으면 그 달 말일로 맞춘다", () => expect(addMonths("2026-01-31", 1)).toBe("2026-02-28"));
  it("음수도 된다", () => expect(addMonths("2026-03-31", -1)).toBe("2026-02-28"));
  it("해를 넘긴다", () => expect(addMonths("2026-11-10", 3)).toBe("2027-02-10"));
});

describe("daysBetween", () => {
  it("두 날짜 사이 일수", () => expect(daysBetween("2026-01-01", "2027-01-01")).toBe(365));
  it("윤년", () => expect(daysBetween("2028-01-01", "2029-01-01")).toBe(366));
});
```
**Step 2:** `npx vitest run lib/calc/date.test.ts` → FAIL(모듈 없음)
**Step 3: 구현**
```ts
const DAY = 86_400_000;
const toUTC = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const fmt = (t: number) => new Date(t).toISOString().slice(0, 10);

export function daysBetween(from: string, to: string): number {
  return Math.round((toUTC(to) - toUTC(from)) / DAY);
}

export function addMonths(date: string, n: number): string {
  const y = +date.slice(0, 4), m = +date.slice(5, 7) - 1 + n, d = +date.slice(8, 10);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return fmt(Date.UTC(y, m, Math.min(d, last)));
}

export function todayISO(now = new Date()): string {
  return fmt(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}
```
**Step 4:** 테스트 PASS
**Step 5:** 커밋 `feat(calc): 날짜 유틸`

### Task 3: 퇴직금

**Files:** Create `lib/calc/severance.ts`, Test `lib/calc/severance.test.ts`

**Step 1: 실패하는 테스트**
```ts
import { describe, expect, it } from "vitest";
import { severance } from "./severance";

describe("severance", () => {
  it("근속 1년 미만이면 0", () => expect(severance("2026-01-01", "2026-12-31", 60_000_000)).toBe(0));
  it("정확히 365일이면 받는다", () => expect(severance("2025-01-01", "2026-01-01", 60_000_000)).toBeGreaterThan(0));
  it("연봉 6천, 3년(1096일), 퇴직일 2026-01-01", () => {
    // 이전 3개월 2025-10-01~12-31 = 92일, 임금 1,500만 → 1일 163,043.47…
    // × 30 × 1096 / 365 = 14,687,313.87… → 내림
    expect(severance("2023-01-01", "2026-01-01", 60_000_000)).toBe(14_687_313);
  });
});
```
**Step 2:** FAIL 확인
**Step 3: 구현**
```ts
import { addMonths, daysBetween } from "./date";

// 근로자퇴직급여 보장법 제8조, 근로기준법 제2조(평균임금). 상여·연차수당 가산은 반영하지 않는다.
export function severance(hireDate: string, quitDate: string, annualGross: number): number {
  const tenure = daysBetween(hireDate, quitDate);
  if (tenure < 365) return 0;
  const days3m = daysBetween(addMonths(quitDate, -3), quitDate);
  const daily = (annualGross / 12) * 3 / days3m;
  return Math.floor((daily * 30 * tenure) / 365);
}
```
**Step 4:** PASS (예시 값이 다르면 손계산을 다시 하고 테스트 값을 고친다 — 구현을 테스트에 맞추지 않는다)
**Step 5:** 커밋 `feat(calc): 퇴직금 계산`

### Task 4: 런웨이·추천 퇴사일

**Files:** Create `lib/calc/runway.ts`, Test `lib/calc/runway.test.ts`

**Step 1: 실패하는 테스트**
```ts
import { describe, expect, it } from "vitest";
import { runwayMonths, recommendQuitDate, type Plan } from "./runway";

const base: Plan = {
  savings: 20_000_000, netMonthly: 4_000_000, expense: 2_000_000,
  annualGross: 60_000_000, hireDate: "2025-06-01", postIncome: 0, targetMonths: 12,
};

describe("runwayMonths", () => {
  it("자금 ÷ 소진액", () => expect(runwayMonths(20_000_000, 2_000_000, 0)).toBe(10));
  it("퇴사 후 수입이 지출 이상이면 무한", () => expect(runwayMonths(0, 2_000_000, 2_000_000)).toBe(Infinity));
  it("자금 0", () => expect(runwayMonths(0, 2_000_000, 0)).toBe(0));
  it("소수 첫째 자리", () => expect(runwayMonths(10_000_000, 3_000_000, 0)).toBe(3.3));
});

describe("recommendQuitDate", () => {
  it("이미 목표를 넘으면 오늘", () => {
    expect(recommendQuitDate({ ...base, savings: 30_000_000 }, "2026-01-10")?.date).toBe("2026-01-10");
  });
  it("저축이 0 이하이고 부족하면 null", () => {
    expect(recommendQuitDate({ ...base, netMonthly: 2_000_000 }, "2026-01-10")).toBeNull();
  });
  it("근속 1년이 되는 달에 퇴직금으로 목표에 닿는다", () => {
    // 2026-01-10 자금 2천(퇴직금 0) → 2026-02-10 2.2천 … 1년(2026-06-01) 지나 첫 달 2026-06-10: 2천+5×200만=3천 + 퇴직금
    const r = recommendQuitDate({ ...base, savings: 14_000_000 }, "2026-01-10");
    expect(r?.date).toBe("2026-06-10");
  });
});
```
**Step 2:** FAIL 확인
**Step 3: 구현**
```ts
import { addMonths } from "./date";
import { severance } from "./severance";

export type Plan = {
  savings: number; netMonthly: number; expense: number; annualGross: number;
  hireDate: string; postIncome: number; targetMonths: number;
};

export function runwayMonths(funds: number, expense: number, postIncome: number): number {
  const burn = expense - postIncome;
  if (burn <= 0) return Infinity;
  return Math.floor((funds / burn) * 10) / 10;
}

export function fundsAt(p: Plan, today: string, k: number) {
  const date = addMonths(today, k);
  const saved = k * (p.netMonthly - p.expense);
  const sev = severance(p.hireDate, date, p.annualGross);
  return { date, saved, severance: sev, total: p.savings + saved + sev };
}

const MAX_MONTHS = 120; // ponytail: 10년 넘는 계획은 "어렵다"로 본다

export function recommendQuitDate(p: Plan, today: string) {
  for (let k = 0; k <= MAX_MONTHS; k++) {
    const f = fundsAt(p, today, k);
    if (runwayMonths(f.total, p.expense, p.postIncome) >= p.targetMonths) return { ...f, months: k };
  }
  return null;
}
```
(테스트 3번은 손계산으로 기대값을 먼저 확인: 2026-06-10 퇴직금 > 0이고 5월에는 목표 미달인지 — 맞지 않으면 테스트 입력을 조정한다.)
**Step 4:** PASS
**Step 5:** 커밋 `feat(calc): 런웨이와 추천 퇴사일`

### Task 5: 계산기 화면 ("출발 안내판")

**Files:**
- Modify: `app/layout.tsx`(lang="ko", 폰트, metadata "D-Day — 언제 나갈 수 있을까"), `app/globals.css`(토큰: `--board` #0e0f11, `--panel` #17191d, `--line` #2a2d33, `--amber` #ffc83d, `--ink` #f3f1ea, `--mute` #8b8f98)
- Create: `app/calculator.tsx`(client), `lib/calc/format.ts`(원 → "1,234만 원", 개월, 날짜 "2027.09.10 (금)")
- Modify: `app/page.tsx` → `<Calculator />`

구성(휴대폰 먼저, ≥900px에서 2열):
1. 머리: 작은 "DEPARTURES · 퇴사 출발 안내" 라벨, 제목 "언제 나갈 수 있을까"
2. 입력 패널: 7칸. 금액은 `inputMode="numeric"` + 만원 접미사, 날짜는 `<input type="date">`, 목표는 6·12·18·24 단추 + 직접 입력. 아래 한 줄 "입력은 이 브라우저에만 저장돼요. 서버로 보내지 않아요."
3. 결과 보드:
   - "지금 나가면" + 플립 숫자 칸(고정폭, 칸마다 배경 분리) `8.4` + "개월"
   - "12개월을 원하면" + 날짜(탑승권 모양 카드: 출발일·D-몇·그때 자금)
   - 불가하면 이유 한 줄(저축 0 이하 / 10년 안에 불가)
   - `<details>` 계산 내역: 모아 둔 돈 + 그때까지 저축 + 퇴직금 = 자금, ÷ 월 소진액
   - 각주: "참고용 계산. 퇴직금은 법정 공식(평균임금 × 30일 × 근속일수/365)이며 상여·연차수당·퇴직연금은 반영하지 않았어요." + 법령 링크(law.go.kr)
4. 버튼 "이 날짜로 퇴사 계획 세우기 →"는 2단계 전까지 비활성 + "곧 열려요" 표시
- 상태: `useState` 초기값 기본 예시, `useEffect`로 `localStorage["dday:plan"]` 읽기/쓰기. 잘못된 값(음수·빈칸)은 0으로.
- 플립: 숫자 바뀔 때 칸마다 `@keyframes flip`(rotateX 90→0, 180ms, 칸마다 30ms 지연). `prefers-reduced-motion`이면 끔.

**Step 1:** `format.ts` 테스트(`1234_0000 → "1,234만 원"`, `Infinity → "무한"`) → FAIL → 구현 → PASS
**Step 2:** 화면 구현
**Step 3:** `npm run lint && npx tsc --noEmit && npm test && npm run build`
**Step 4:** 브라우저 확인(1440·390): 입력 바꾸면 결과 즉시 변경, 새로고침 후 값 유지, 퇴사 후 수입 ≥ 지출이면 "무한", 콘솔 오류 없음
**Step 5:** 커밋 `feat: 런웨이 계산기 첫 화면 (출발 안내판)`

### Task 6: README와 마무리

**Files:** Modify `README.md`(서비스 소개, 실행 `npm run dev`, 테스트, 계산 근거, 단계 로드맵), `.gitignore`(Next 기본)

**Step 1:** README 교체
**Step 2:** 전체 검사 다시 실행
**Step 3:** 커밋 `docs: 웹 서비스 README`
**Step 4:** push, PR 생성(base는 `ls-remote`로 판정 → main), 리뷰(`upstream-core:code-review`), 사용자 승인 후 머지
**Step 5(사용자 확인 필요):** Vercel 프로젝트 연결·배포 — 계정 작업이라 사용자에게 먼저 묻는다
