import type { Procedure } from "./timeline";

// 공식 출처(법령·공단·고용노동부)로 확인한 항목만 둔다. flex = 법정 기한이 아닌 권장 시점.
const C = "2026-12-17";
const law = (name: string, article: string) => ({
  label: `${name} ${article}`,
  url: `https://www.law.go.kr/법령/${name.replaceAll(" ", "")}/${article}`,
});

export const PROCEDURES: Procedure[] = [
  {
    id: "notice",
    title: "회사에 사직 의사 알리기",
    offset: -30,
    flex: true,
    what: "기간을 정하지 않은 근로계약은 사직을 알린 뒤 1개월이 지나야 효력이 생겨요(월급제는 그다음 임금 기간이 지나야). 회사 취업규칙의 통보 기간도 함께 확인하세요.",
    source: law("민법", "제660조"),
    checked: C,
  },
  {
    id: "certificate",
    title: "경력증명서(사용증명서) 요청",
    offset: -3,
    flex: true,
    what: "퇴직한 뒤에도 청구하면 회사는 사실대로 바로 발급해야 해요. 마지막 출근 전에 받아 두면 편해요.",
    source: law("근로기준법", "제39조"),
    checked: C,
  },
  {
    id: "separation-notice",
    title: "이직확인서 요청 (실업급여를 신청할 때만)",
    offset: -3,
    flex: true,
    what: "실업급여를 신청하려면 회사가 고용센터에 이직확인서를 내야 해요. 다만 스스로 그만두면 정당한 사유가 있을 때만 받을 수 있어요.",
    source: law("고용보험법", "제42조"),
    checked: C,
  },
  {
    id: "unemployment",
    title: "고용센터에 실업 신고 (실업급여 대상일 때)",
    offset: 1,
    flex: true,
    what: "실업급여는 이직한 다음 날부터 12개월 안에만 받을 수 있어요. 대상이라면 늦지 않게 거주지 고용센터에 신고하세요.",
    source: law("고용보험법", "제48조"),
    checked: C,
  },
  {
    id: "settlement",
    title: "남은 임금·미사용 연차수당 입금 확인",
    offset: 14,
    what: "회사는 퇴직 후 14일 안에 임금과 보상금을 지급해야 해요(서로 합의하면 연장 가능). 쓰지 못한 연차수당도 이때 정산한다는 것이 고용노동부 해석이에요.",
    source: law("근로기준법", "제36조"),
    checked: C,
  },
  {
    id: "severance",
    title: "퇴직금 입금 확인 (IRP 계좌)",
    offset: 14,
    what: "퇴직금은 퇴직 후 14일 안에 지급해야 하고, 원칙적으로 개인형 퇴직연금(IRP) 계좌로 받아요(55세 이후 퇴직 등은 예외). 계좌를 미리 만들어 두세요.",
    source: law("근로자퇴직급여 보장법", "제9조"),
    checked: C,
  },
  {
    id: "health-insurance",
    title: "건강보험 임의계속가입 검토",
    offset: 30,
    flex: true,
    what: "퇴직 전 18개월 중 직장가입 기간이 1년 이상이면 신청할 수 있어요. 첫 지역보험료 고지서의 납부기한에서 2개월이 지나기 전에 신청하면 최대 36개월 동안 직장 때 수준의 보험료를 내요. 고지서가 오면 비교해 보세요.",
    source: { label: "국민건강보험공단 임의계속가입 안내", url: "https://www.nhis.or.kr/nhis/policy/wbhada05500m01.do" },
    checked: C,
  },
  {
    id: "pension",
    title: "국민연금 지역가입 신고 또는 납부예외 신청",
    offset: 31,
    rule: "nextMonth15",
    flex: true,
    what: "직장가입자 자격을 잃은 날이 속한 달의 다음 달 15일까지 지역가입자로 신고하거나, 소득이 없으면 납부예외를 신청해요.",
    source: law("국민연금법 시행규칙", "제41조"),
    checked: C,
  },
  {
    id: "tax-receipt",
    title: "근로소득 원천징수영수증 받기",
    offset: 32,
    rule: "nextMonthEnd",
    flex: true,
    what: "중도 퇴사하면 마지막 급여 때 회사가 연말정산을 해요. 영수증은 퇴사한 달 급여를 받은 달의 다음 달 말일까지 발급돼요. 다른 소득이 있으면 다음 해 5월 종합소득세 신고 때 필요해요.",
    source: law("소득세법", "제143조"),
    checked: C,
  },
];
