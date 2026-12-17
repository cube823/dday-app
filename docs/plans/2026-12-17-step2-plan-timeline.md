# 2단계: 퇴사일 → 절차 타임라인 → 준비 퀘스트 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 계산기에서 고른 퇴사일로 `/plan` 화면을 열어, 날짜순 절차 체크리스트(탑승 수속)와 퇴사 목적별 준비 퀘스트(XP·레벨·연속 기록)를 브라우저에 저장하며 관리한다.

**Architecture:** 날짜 계산은 `lib/timeline/`, 퀘스트·XP는 `lib/quests/`의 순수 함수로 두고 Vitest로 검증한다. 절차 내용은 `lib/timeline/procedures.ts` 데이터 한 곳에 출처 URL·확인일과 함께 둔다(출처 확인 못 한 항목은 넣지 않는다). 화면 상태는 1단계와 같은 `useSyncExternalStore` + `localStorage` 저장소를 공용 모듈로 빼서 함께 쓴다.

**Tech Stack:** 1단계와 같음 (Next.js 16, React 19, Vitest).

설계: `docs/plans/2026-12-17-web-service-design.md`

---

## 규칙 (확정)

- 저장 키: `dday:plan`(1단계 입력, 그대로), `dday:trip`(새로 추가) = `{ quitDate, purpose, done: Record<procId, string(완료일)>, quests: Quest[], xp, streak, lastActive }`
- 절차 날짜: `offset`(퇴사일 기준 일수). 퇴사 전 할 일(`offset < 0`)이 주말이면 직전 금요일로 당긴다. 퇴사 뒤 법정 기한(`offset > 0`)이 주말이면 다음 월요일로 민다(민법 제161조: 기간 말일이 토요일·공휴일이면 그 다음 날 만료). 공휴일은 반영하지 않는다(화면에 표시).
- 긴급도(이전 앱 계승, 완료하지 않은 항목만): 남은 날 ≤ 0 위험, ≤ 2 급박, ≤ 6 주의, 그 외 여유.
- 퇴사 목적: `job`(이직) · `startup`(창업) · `freelance`(프리랜서) · `rest`(휴식). 목적마다 추천 퀘스트 5~6개.
- XP(이전 앱 계승): easy 50 · normal 100 · hard 200 · epic 500. 레벨 N → N+1에 N × 150 XP(누적). 연속 기록: 마지막 활동이 오늘이면 그대로, 어제면 +1, 그 외 1.
- 계산기 버튼 "이 날짜로 퇴사 계획 세우기"는 추천 퇴사일을 `quitDate`로 저장하고 `/plan`으로 간다. `/plan`에서 날짜·목적을 바꿀 수 있다.

---

### Task 1: 공용 저장소 모듈

**Files:** Create `lib/store.ts`(키별 `useStored(key, parse)` + `write(key, value)`), Modify `app/calculator.tsx`(새 모듈 사용, 동작 그대로)

- 1단계 `subscribe/listeners/readRaw`를 키 단위로 일반화. 서버 스냅샷 null.
- 검사: 기존 테스트·빌드 통과, 계산기 동작 그대로.

### Task 2: 절차 날짜 계산 (TDD)

**Files:** Create `lib/timeline/timeline.ts`, Test `lib/timeline/timeline.test.ts`

테스트:
- `dueDate("2027-03-31", -30)` → 2027-03-01(월) 그대로
- 퇴사 전 항목이 토요일 → 직전 금요일 (`dueDate("2027-03-31", -4)` = 2027-03-27(토) → 2027-03-26)
- 퇴사 뒤 항목이 일요일 → 다음 월요일 (`dueDate("2027-03-31", 11)` = 2027-04-11(일) → 2027-04-12)
- `urgency(due, today, done)`: done → "done", 남은 날 0 → danger, 2 → urgent, 6 → warning, 7 → safe
- `buildTimeline(quitDate, today, done, procedures)`: 날짜순 정렬, 퇴사일 항목(offset 0) 포함

### Task 3: 퀘스트·XP (TDD)

**Files:** Create `lib/quests/progress.ts`, `lib/quests/catalog.ts`, Test `lib/quests/progress.test.ts`

테스트:
- `levelFromXp(0)` = 1, `(149)` = 1, `(150)` = 2, `(449)` = 2, `(450)` = 3
- `nextLevelAt(1)` = 150, `(2)` = 450
- `nextStreak(3, "2027-01-09", "2027-01-10")` = 4, 같은 날 = 3, 이틀 전 = 1, null = 1
- `complete(state, questId, today)`: 그 퀘스트 done, xp += 난이도 XP, 연속 기록 갱신, 이미 완료면 그대로
- `catalog`: 목적 4개 모두 퀘스트 ≥ 5, id 중복 없음

### Task 4: 절차 데이터

**Files:** Create `lib/timeline/procedures.ts`

- 조사 결과(`procedures-research.md`, 공식 출처 확인)에서 VERIFIED 항목만. 항목마다 `{ id, title, offset, what, source: { label, url }, checked: "2026-12-17" }`.
- 테스트: 모든 항목에 https 출처, id 중복 없음.

### Task 5: `/plan` 화면

**Files:** Create `app/plan/page.tsx`, `app/plan/plan.tsx`(client), Modify `app/calculator.tsx`(버튼 활성), `app/globals.css`

- 머리: 출발일(날짜 입력) + 플립 D-Day + 목적 선택 + 계산기에서 넣은 값으로 그날 런웨이 한 줄. 계산기 입력이 없으면 "계산기에서 먼저" 링크.
- 탭 2개(`role="tablist"`): 탑승 수속(절차 타임라인: 날짜·D-n·긴급도 배지·체크·출처 링크) / 준비 퀘스트(레벨·XP 바·연속 기록, 퀘스트 카드 완료 버튼, 직접 추가: 제목 + 난이도)
- `quitDate`가 없으면 계산기로 안내.
- 검사: lint·tsc·test·build, 브라우저 1440·390(계산기 → 버튼 → /plan, 체크 유지, 완료 시 XP·레벨, 날짜 바꾸면 타임라인 이동), 콘솔 오류 없음.

### Task 6: 마무리

README 로드맵 갱신, PR, 리뷰, 사용자 승인 후 머지.
