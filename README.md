# D-Day — 언제 나갈 수 있을까

퇴사를 준비하는 직장인을 위한 웹 서비스. 모은 돈·월급·지출을 넣으면 지금 나갔을 때 버틸 수 있는 기간(런웨이)과, 원하는 만큼 버티려면 언제까지 다녀야 하는지(추천 퇴사일)를 계산한다.

가입 없이 쓰고, 입력은 브라우저(`localStorage`)에만 저장한다. 서버로 보내지 않는다.

## 로드맵

1. 런웨이 계산기 (`/`)
2. **내 퇴사 계획 (`/plan`)** ← 지금: 퇴사일 기준 절차 타임라인 9개(법령·공단 출처, 법정 기한/권장 시점 구분, 주말 보정) + 퇴사 목적별 준비 퀘스트(XP·레벨·연속 기록)
3. 로그인(Supabase)과 저장, 가입 시 브라우저 데이터 이전
4. 포트폴리오 반영

설계: [`docs/plans/2026-12-17-web-service-design.md`](docs/plans/2026-12-17-web-service-design.md)

이전 Electron 데스크톱 앱(퀘스트·도파민 내성)은 `v1-electron` 태그에 있다.

## 계산 근거

- 퇴직금: 1일 평균임금 × 30일 × 근속일수 ÷ 365 (근로자퇴직급여 보장법 제8조). 평균임금은 퇴직 전 3개월 임금 총액 ÷ 그 기간 일수(근로기준법 제2조). 근속 1년 미만은 0. 상여·연차수당·퇴직연금(DC)은 반영하지 않는다.
- 런웨이: (모은 돈 + 퇴직금) ÷ (월 지출 − 퇴사 후 월 수입). 소진액이 0 이하면 무한.
- 추천 퇴사일: 오늘부터 한 달씩 미루며 (실수령 − 지출)을 쌓고 그날 기준 퇴직금을 더해, 원하는 런웨이에 처음 닿는 날. 10년 안에 못 닿으면 없음.
- 절차: `lib/timeline/procedures.ts`에 항목마다 근거 법령·기관 링크와 확인일(2026-12-17). 퇴사 전 할 일이 주말이면 금요일로, 퇴사 뒤 기한이 주말이면 월요일로(민법 제161조). 공휴일은 반영하지 않는다.
- 실업급여는 자발적 퇴사 시 원칙적으로 받을 수 없어 넣지 않는다.

모두 참고용 계산이다.

## 개발

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # Vitest (lib)
npm run build   # 정적 사이트를 out/에 만든다
```

배포: Cloudflare Pages가 main을 받아 `npm run build` → `out/`을 올린다.

### 계획 저장 (Supabase, 선택)

로그인 없이도 전부 쓸 수 있고, 입력은 브라우저 `localStorage`에 남는다. 저장하려면 이메일 링크로 로그인한다.

1. Supabase 프로젝트의 SQL Editor에서 `supabase/schema.sql`을 실행한다 (`plans` 표 + 본인 행만 읽고 쓰는 RLS)
2. Authentication → URL Configuration: Site URL `https://dday-app.pages.dev`, Redirect URLs에 `https://dday-app.pages.dev/**`, `http://localhost:3000/**`
3. `.env.example`을 `.env.local`로 복사해 URL·anon 키를 넣는다. Cloudflare Pages에도 같은 두 변수를 넣고 다시 배포한다

동기화 규칙(`lib/sync.ts`): 로그인하면 서버에 계획이 있으면 내려받고, 없으면 이 브라우저 것을 올린다. 로그인 중 고친 것은 0.8초 뒤 올리고, 못 올렸으면 다음에 열 때 먼저 올린다. 로그아웃하면 이 브라우저의 계획을 지운다.

스택: Next.js 16 · React 19 · TypeScript · Tailwind 4 · Vitest · Supabase
