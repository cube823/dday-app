import type { Difficulty } from "./progress";

export type PurposeId = "job" | "startup" | "freelance" | "rest";

export const PURPOSES: { id: PurposeId; label: string; dest: string }[] = [
  { id: "job", label: "이직", dest: "NEXT JOB" },
  { id: "startup", label: "창업", dest: "STARTUP" },
  { id: "freelance", label: "프리랜서", dest: "FREELANCE" },
  { id: "rest", label: "휴식", dest: "REST" },
];

type Seed = { id: string; title: string; difficulty: Difficulty };

export const CATALOG: Record<PurposeId, Seed[]> = {
  job: [
    { id: "job-resume", title: "이력서를 최신 경력으로 고치기", difficulty: "normal" },
    { id: "job-portfolio", title: "대표 작업 3개로 포트폴리오 정리", difficulty: "hard" },
    { id: "job-targets", title: "지원할 회사 10곳 목록 만들기", difficulty: "normal" },
    { id: "job-mock", title: "모의 면접 1회 해 보기", difficulty: "normal" },
    { id: "job-reference", title: "추천해 줄 동료 2명에게 미리 부탁하기", difficulty: "easy" },
    { id: "job-salary", title: "연봉 협상 최저선 정하기", difficulty: "easy" },
  ],
  startup: [
    { id: "su-problem", title: "풀 문제를 한 문장으로 쓰기", difficulty: "easy" },
    { id: "su-interview", title: "잠재 고객 10명 인터뷰", difficulty: "epic" },
    { id: "su-prototype", title: "가장 작은 시제품 만들기", difficulty: "epic" },
    { id: "su-first", title: "돈 내는 첫 고객 1명 찾기", difficulty: "hard" },
    { id: "su-budget", title: "6개월 예산표 만들기", difficulty: "normal" },
    { id: "su-register", title: "사업자 등록 절차 알아보기", difficulty: "easy" },
  ],
  freelance: [
    { id: "fl-menu", title: "할 수 있는 일과 단가표 만들기", difficulty: "normal" },
    { id: "fl-site", title: "작업 사례를 모은 소개 페이지 만들기", difficulty: "hard" },
    { id: "fl-leads", title: "첫 의뢰처 후보 10곳 정리", difficulty: "normal" },
    { id: "fl-contract", title: "계약서 양식 준비", difficulty: "normal" },
    { id: "fl-tax", title: "프리랜서 세금 신고 방법 알아보기", difficulty: "easy" },
  ],
  rest: [
    { id: "rest-list", title: "쉬는 동안 하고 싶은 일 목록 쓰기", difficulty: "easy" },
    { id: "rest-budget", title: "쉬는 동안의 월 예산 확정", difficulty: "normal" },
    { id: "rest-health", title: "건강검진 예약", difficulty: "easy" },
    { id: "rest-return", title: "다시 일을 시작할 시점 정하기", difficulty: "normal" },
    { id: "rest-learn", title: "배우고 싶은 것 하나 시작하기", difficulty: "normal" },
  ],
};
