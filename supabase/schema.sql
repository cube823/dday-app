-- D-Day 계획 저장. Supabase 대시보드 → SQL Editor에서 한 번 실행한다.
-- 사용자당 한 줄. form = 계산기 입력, trip = 퇴사일·목적·절차 체크·퀘스트·XP (브라우저 localStorage와 같은 모양)
create table if not exists public.plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  form jsonb,
  trip jsonb,
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;

create policy "plans: 본인 조회" on public.plans for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "plans: 본인 추가" on public.plans for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "plans: 본인 수정" on public.plans for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "plans: 본인 삭제" on public.plans for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 새 프로젝트에서 표가 Data API에 자동으로 열리지 않는 설정일 때를 위해 명시한다. anon에는 주지 않는다.
grant select, insert, update, delete on public.plans to authenticated;
