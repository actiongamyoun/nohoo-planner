// ─────────────────────────────────────────────
// nohoo-planner · Defaults & Constants
// ─────────────────────────────────────────────

// 한국인 기대수명 (연령별 평균 + 보수적 여유 5세)
// 통계청 생명표 2023 기반, 노후 계획용 보수적 조정
export function getDefaultLifeExpectancy(currentAge) {
  if (currentAge < 30) return 90;
  if (currentAge < 40) return 90;
  if (currentAge < 50) return 90;
  if (currentAge < 60) return 91;
  if (currentAge < 70) return 89;
  return 88;
}

// 평균 노후 적정 생활비 (국민연금공단 2023 노후 생활비 설문 기반)
// 부부 기준 적정 생활비: 약 277만원/월
// 1인 기준 적정 생활비: 약 177만원/월
export const DEFAULT_MONTHLY_NEED = 280; // 만원

// 평균 국민연금 수령액 (월)
// 2024년 기준 노령연금 평균 수령액 약 64만원
// 가입기간 길수록 더 받음. 적당한 가입기간(20~25년) 기준 약 80~130만원
export const DEFAULT_NPS = 100; // 만원

// 국민연금 수령 시작 나이 (1969년생 이후 기준)
export const DEFAULT_NPS_AGE = 65;

// 인플레이션
export const DEFAULT_INFLATION = 0.025;

// 은퇴 나이 (고정)
export const DEFAULT_RETIRE_AGE = 60;

// 자산군별 기대 수익률 및 변동성
export const ASSET_RETURNS = {
  stock: { mu: 0.08, sigma: 0.18, name: 'S&P 500 / 글로벌 주식 ETF' },
  bond: { mu: 0.04, sigma: 0.06, name: '국내 채권 ETF / 국고채' },
  cash: { mu: 0.03, sigma: 0.01, name: '예적금 / MMF / CMA' },
};

// IRP 위험자산 한도
export const IRP_RISK_LIMIT = 0.7;

// 4개 시나리오 정의 (인출기 자산배분)
export const SCENARIOS = {
  conservative: {
    id: 'conservative',
    name: '안정형',
    nameEn: 'Conservative',
    description: '변동성 최소화, 안정 우선',
    color: 'var(--info)',
    icon: '🛡️',
    pension: { stock: 30, bond: 50, cash: 20 },
    irp: { stock: 30, bond: 50, cash: 20 },
    severance: { stock: 30, bond: 50, cash: 20 },
    risk: '낮음',
  },
  balanced: {
    id: 'balanced',
    name: '균형형',
    nameEn: 'Balanced',
    description: '안정과 성장의 균형 (대부분 추천)',
    color: 'var(--success)',
    icon: '⚖️',
    pension: { stock: 60, bond: 30, cash: 10 },
    irp: { stock: 60, bond: 30, cash: 10 },
    severance: { stock: 50, bond: 40, cash: 10 },
    risk: '보통',
    recommended: true,
  },
  growth: {
    id: 'growth',
    name: '성장형',
    nameEn: 'Growth',
    description: '주식 비중 높이고 성장 추구',
    color: 'var(--warn)',
    icon: '📈',
    pension: { stock: 80, bond: 15, cash: 5 },
    irp: { stock: 70, bond: 25, cash: 5 }, // IRP 70% 한도
    severance: { stock: 70, bond: 25, cash: 5 },
    risk: '높음',
  },
  aggressive: {
    id: 'aggressive',
    name: '공격형',
    nameEn: 'Aggressive',
    description: '최대 성장, 변동성 감수',
    color: 'var(--danger)',
    icon: '🚀',
    pension: { stock: 95, bond: 5, cash: 0 },
    irp: { stock: 70, bond: 30, cash: 0 }, // IRP 70% 한도
    severance: { stock: 80, bond: 15, cash: 5 },
    risk: '매우 높음',
  },
};

// 적립기 수익률 (S&P 100% 가정)
export const ACCUM_STOCK_RATE = 0.08;
export const ACCUM_IRP_RATE = 0.08 * 0.7 + 0.04 * 0.3; // 6.8%

// 게스트 모드 예시 데이터
export const GUEST_EXAMPLE = {
  currentAge: 45,
  retireAge: 60,
  lifeExpectancy: 90,
  monthlyNeed: 280,
  inflation: 0.025,
  npsMonthly: 110,
  npsStartAge: 65,
  severance: 20000,
  assets: {
    pension: 3000,    // 연금저축 평가액
    irp: 1500,        // IRP 평가액
    savings: 5000,    // 예적금
    investment: 2000, // 일반 투자
  },
  // 매월 추가 저축 가능액 (가이드용)
  monthlyContrib: {
    pension: 50,
    irp: 25,
    savings: 20,
    investment: 0,
  },
  isGuest: true,
};
