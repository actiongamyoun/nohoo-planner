// ─────────────────────────────────────────────
// nohoo-planner · Core Calculation
// 역방향 계산: 목표 → 필요 수익률
// ─────────────────────────────────────────────

import {
  ACCUM_STOCK_RATE,
  ACCUM_IRP_RATE,
  ASSET_RETURNS,
  SCENARIOS,
  DEFAULT_NPS_AGE,
} from '../data/defaults.js';

/**
 * 인플레이션 반영 명목금액 계산
 * 현재가치 → 미래의 명목금액
 */
export function toFutureValue(presentValue, years, inflation) {
  return presentValue * Math.pow(1 + inflation, years);
}

/**
 * 미래의 명목금액 → 현재가치
 */
export function toPresentValue(futureValue, years, inflation) {
  return futureValue / Math.pow(1 + inflation, years);
}

/**
 * 자산배분에서 가중평균 수익률 계산
 */
export function blendedReturn(allocation) {
  return (
    (allocation.stock / 100) * ASSET_RETURNS.stock.mu +
    (allocation.bond / 100) * ASSET_RETURNS.bond.mu +
    (allocation.cash / 100) * ASSET_RETURNS.cash.mu
  );
}

/**
 * 자산배분에서 변동성 계산 (단순화: 무상관 가정)
 */
export function blendedVolatility(allocation) {
  const v2 =
    Math.pow((allocation.stock / 100) * ASSET_RETURNS.stock.sigma, 2) +
    Math.pow((allocation.bond / 100) * ASSET_RETURNS.bond.sigma, 2) +
    Math.pow((allocation.cash / 100) * ASSET_RETURNS.cash.sigma, 2);
  return Math.sqrt(v2);
}

/**
 * 60세 시점까지 자산 적립 계산
 * 연금저축은 S&P 100% (적립기), IRP는 70% 위험자산 제한
 */
export function accumulateAssets(plan) {
  const yearsToRetire = plan.retireAge - plan.currentAge;
  if (yearsToRetire <= 0) return plan.assets;

  const { pension = 0, irp = 0, savings = 0, investment = 0 } = plan.assets;
  const contrib = plan.monthlyContrib || { pension: 0, irp: 0, savings: 0, investment: 0 };

  // 연 환산 (월 → 연)
  const annualContribPension = (contrib.pension || 0) * 12;
  const annualContribIrp = (contrib.irp || 0) * 12;
  const annualContribSavings = (contrib.savings || 0) * 12;
  const annualContribInvest = (contrib.investment || 0) * 12;

  // 수익률
  const ratePension = ACCUM_STOCK_RATE;          // 연금저축: S&P 100%
  const rateIrp = ACCUM_IRP_RATE;                // IRP: 70% 주식 + 30% 채권
  const rateSavings = 0.03;                       // 예적금
  const rateInvest = ACCUM_STOCK_RATE;            // 일반 투자: 주식 가정

  let bPension = pension;
  let bIrp = irp;
  let bSavings = savings;
  let bInvest = investment;

  for (let y = 0; y < yearsToRetire; y++) {
    bPension = (bPension + annualContribPension) * (1 + ratePension);
    bIrp = (bIrp + annualContribIrp) * (1 + rateIrp);
    bSavings = (bSavings + annualContribSavings) * (1 + rateSavings);
    bInvest = (bInvest + annualContribInvest) * (1 + rateInvest);
  }

  return {
    pension: bPension,
    irp: bIrp,
    savings: bSavings,
    investment: bInvest,
    total: bPension + bIrp + bSavings + bInvest,
  };
}

/**
 * 노후 생애 총 필요액 (인플레 반영, 현재가치 기준 입력)
 * 은퇴 시점부터 기대수명까지의 명목 누적금액
 */
export function calculateTotalNeeded(plan) {
  const yearsToRetire = plan.retireAge - plan.currentAge;
  const retireYears = plan.lifeExpectancy - plan.retireAge;
  if (retireYears <= 0) return 0;

  let total = 0;
  for (let y = 0; y < retireYears; y++) {
    // y년차의 명목 월 생활비 (인플레 누적)
    const yearsFromNow = yearsToRetire + y;
    const monthlyNominal = toFutureValue(plan.monthlyNeed, yearsFromNow, plan.inflation);
    total += monthlyNominal * 12;
  }
  return total;
}

/**
 * 국민연금 + 퇴직금이 커버하는 명목 금액
 */
export function calculateGuaranteedIncome(plan) {
  const yearsToRetire = plan.retireAge - plan.currentAge;
  const npsStartAge = plan.npsStartAge || DEFAULT_NPS_AGE;
  const npsStartYearOffset = npsStartAge - plan.retireAge; // 은퇴 후 몇 년 뒤 NPS 시작
  const retireYears = plan.lifeExpectancy - plan.retireAge;

  // 국민연금: 명목 가치 (수령 시작 시점 인플레 반영)
  // 단, 국민연금은 물가연동(실제로는 다소 후행)이므로 현재가치 기준으로 단순화하되
  // 은퇴 시점의 명목으로 변환 후 매년 인플레 적용
  let npsTotal = 0;
  for (let y = npsStartYearOffset; y < retireYears; y++) {
    if (y < 0) continue;
    const yearsFromNow = yearsToRetire + y;
    // 국민연금은 물가연동이므로 현재가치 입력값을 그 시점의 명목으로
    const monthlyNominal = toFutureValue(plan.npsMonthly, yearsFromNow, plan.inflation);
    npsTotal += monthlyNominal * 12;
  }

  // 퇴직금은 일시금 (은퇴 시점 명목)
  // 사용자가 입력한 퇴직금은 현재가치 기준이라고 가정 → 은퇴시점 명목으로 환산
  const severanceNominal = toFutureValue(plan.severance, yearsToRetire, plan.inflation);

  return {
    npsTotal,
    severance: severanceNominal,
    total: npsTotal + severanceNominal,
  };
}

/**
 * 핵심: 부족 자산을 메우기 위한 필요 수익률 계산
 *
 * 사용자가 현재 자산을 적립하고 + 매월 저축을 추가하면서
 * 은퇴 시점에 도달해야 할 목표 자산을 만들기 위한 인출기 평균 수익률
 *
 * 사실 더 정확하게는: 인출기에 (필요액 - 보장수입)을 충당할 수 있는 자산이
 * 되도록 적립기에 어느 수익률로 굴려야 하는지
 *
 * 이 함수는 인출기 평균 수익률을 역산
 */

/**
 * 인출기 시뮬레이션 (deterministic) - 잔고 추적
 * 은퇴자산이 인출기 동안 어떻게 변하는지 시뮬
 * 매년: 인출 → 운용 (연말 평가)
 */
export function simulateWithdrawal(plan, scenario, startingAssets) {
  const retireYears = plan.lifeExpectancy - plan.retireAge;
  const npsStartAge = plan.npsStartAge || DEFAULT_NPS_AGE;
  const yearsToRetire = plan.retireAge - plan.currentAge;

  const ratePension = blendedReturn(scenario.pension);
  const rateIrp = blendedReturn(scenario.irp);
  const rateSev = blendedReturn(scenario.severance);

  // 시작 잔고 (은퇴시점 명목)
  let bPension = startingAssets.pension || 0;
  let bIrp = startingAssets.irp || 0;
  let bSavings = startingAssets.savings || 0;
  let bInvestment = startingAssets.investment || 0;
  // 퇴직금은 IRP로 받아서 운용
  let bSeverance = toFutureValue(plan.severance, yearsToRetire, plan.inflation);

  const rateSavingsW = 0.03;
  const rateInvestmentW = blendedReturn(scenario.pension); // 일반투자도 동일 자산배분

  const rows = [];

  for (let y = 0; y < retireYears; y++) {
    const age = plan.retireAge + y;
    const yearsFromNow = yearsToRetire + y;

    // 그 해 명목 월 생활비
    const monthlyNominal = toFutureValue(plan.monthlyNeed, yearsFromNow, plan.inflation);
    const annualNeed = monthlyNominal * 12;

    // 국민연금 수령
    const npsAnnual =
      age >= npsStartAge ? toFutureValue(plan.npsMonthly, yearsFromNow, plan.inflation) * 12 : 0;

    // 부족분을 자산에서 인출 (우선순위: 일반투자 → 예적금 → 연금저축 → IRP → 퇴직금IRP)
    let shortfall = annualNeed - npsAnnual;

    if (shortfall > 0 && bInvestment > 0) {
      const take = Math.min(shortfall, bInvestment);
      bInvestment -= take;
      shortfall -= take;
    }
    if (shortfall > 0 && bSavings > 0) {
      const take = Math.min(shortfall, bSavings);
      bSavings -= take;
      shortfall -= take;
    }
    if (shortfall > 0 && bPension > 0) {
      const take = Math.min(shortfall, bPension);
      bPension -= take;
      shortfall -= take;
    }
    if (shortfall > 0 && bIrp > 0) {
      const take = Math.min(shortfall, bIrp);
      bIrp -= take;
      shortfall -= take;
    }
    if (shortfall > 0 && bSeverance > 0) {
      const take = Math.min(shortfall, bSeverance);
      bSeverance -= take;
      shortfall -= take;
    }

    // 운용 수익 (연말)
    bPension = Math.max(0, bPension) * (1 + ratePension);
    bIrp = Math.max(0, bIrp) * (1 + rateIrp);
    bSeverance = Math.max(0, bSeverance) * (1 + rateSev);
    bSavings = Math.max(0, bSavings) * (1 + rateSavingsW);
    bInvestment = Math.max(0, bInvestment) * (1 + rateInvestmentW);

    const totalBal = bPension + bIrp + bSeverance + bSavings + bInvestment;

    rows.push({
      age,
      yearOffset: y,
      monthlyNominal,
      annualNeed,
      npsAnnual,
      shortfall: shortfall > 0 ? shortfall : 0,
      pension: bPension,
      irp: bIrp,
      severance: bSeverance,
      savings: bSavings,
      investment: bInvestment,
      total: totalBal,
      // 실질가치 (현재가치 환산)
      totalReal: toPresentValue(totalBal, yearsFromNow, plan.inflation),
    });
  }

  // 소진 여부
  const depleted = rows.some(r => r.shortfall > 0);
  const depletedAge = depleted ? rows.find(r => r.shortfall > 0).age : null;

  return {
    rows,
    depleted,
    depletedAge,
    endBalance: rows[rows.length - 1]?.total || 0,
    endBalanceReal: rows[rows.length - 1]?.totalReal || 0,
  };
}

/**
 * 몬테카를로 시뮬레이션 - 성공률 계산
 */
function randn() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function monteCarloSuccess(plan, scenario, startingAssets, runs = 300) {
  const retireYears = plan.lifeExpectancy - plan.retireAge;
  const npsStartAge = plan.npsStartAge || DEFAULT_NPS_AGE;
  const yearsToRetire = plan.retireAge - plan.currentAge;

  const muPension = blendedReturn(scenario.pension);
  const sigPension = blendedVolatility(scenario.pension);
  const muIrp = blendedReturn(scenario.irp);
  const sigIrp = blendedVolatility(scenario.irp);
  const muSev = blendedReturn(scenario.severance);
  const sigSev = blendedVolatility(scenario.severance);

  let successCount = 0;
  const endBalances = [];

  for (let r = 0; r < runs; r++) {
    let bPension = startingAssets.pension || 0;
    let bIrp = startingAssets.irp || 0;
    let bSavings = startingAssets.savings || 0;
    let bInvestment = startingAssets.investment || 0;
    let bSeverance = toFutureValue(plan.severance, yearsToRetire, plan.inflation);

    let everDepleted = false;

    for (let y = 0; y < retireYears; y++) {
      const age = plan.retireAge + y;
      const yearsFromNow = yearsToRetire + y;

      const monthlyNominal = toFutureValue(plan.monthlyNeed, yearsFromNow, plan.inflation);
      const annualNeed = monthlyNominal * 12;
      const npsAnnual =
        age >= npsStartAge ? toFutureValue(plan.npsMonthly, yearsFromNow, plan.inflation) * 12 : 0;

      let shortfall = annualNeed - npsAnnual;

      if (shortfall > 0 && bInvestment > 0) {
        const t = Math.min(shortfall, bInvestment); bInvestment -= t; shortfall -= t;
      }
      if (shortfall > 0 && bSavings > 0) {
        const t = Math.min(shortfall, bSavings); bSavings -= t; shortfall -= t;
      }
      if (shortfall > 0 && bPension > 0) {
        const t = Math.min(shortfall, bPension); bPension -= t; shortfall -= t;
      }
      if (shortfall > 0 && bIrp > 0) {
        const t = Math.min(shortfall, bIrp); bIrp -= t; shortfall -= t;
      }
      if (shortfall > 0 && bSeverance > 0) {
        const t = Math.min(shortfall, bSeverance); bSeverance -= t; shortfall -= t;
      }

      if (shortfall > 0) everDepleted = true;

      // 운용 (랜덤 수익률)
      const retPension = muPension + sigPension * randn();
      const retIrp = muIrp + sigIrp * randn();
      const retSev = muSev + sigSev * randn();
      bPension = Math.max(0, bPension) * (1 + retPension);
      bIrp = Math.max(0, bIrp) * (1 + retIrp);
      bSeverance = Math.max(0, bSeverance) * (1 + retSev);
      bSavings = Math.max(0, bSavings) * (1 + 0.03);
      bInvestment = Math.max(0, bInvestment) * (1 + retPension);
    }

    if (!everDepleted) successCount++;
    endBalances.push(bPension + bIrp + bSeverance + bSavings + bInvestment);
  }

  endBalances.sort((a, b) => a - b);

  return {
    successRate: successCount / runs,
    medianEnd: endBalances[Math.floor(runs * 0.5)],
    p10End: endBalances[Math.floor(runs * 0.1)],
    p90End: endBalances[Math.floor(runs * 0.9)],
  };
}

/**
 * 4개 시나리오 모두 평가
 */
export function evaluateAllScenarios(plan) {
  const startingAssets = accumulateAssets(plan);

  const results = {};
  for (const key of Object.keys(SCENARIOS)) {
    const scenario = SCENARIOS[key];
    const det = simulateWithdrawal(plan, scenario, startingAssets);
    const mc = monteCarloSuccess(plan, scenario, startingAssets, 300);
    results[key] = {
      scenario,
      det,
      mc,
      blendedRatePension: blendedReturn(scenario.pension),
      blendedRateIrp: blendedReturn(scenario.irp),
      blendedRateSev: blendedReturn(scenario.severance),
    };
  }

  return {
    startingAssets,
    results,
  };
}

/**
 * 현실성 진단: 어느 시나리오가 가장 적합한지 추천
 */
export function diagnose(plan) {
  const all = evaluateAllScenarios(plan);
  const results = all.results;

  // 각 시나리오의 성공률 비교
  const scored = Object.entries(results).map(([key, r]) => ({
    key,
    successRate: r.mc.successRate,
    risk: r.scenario.risk,
  }));

  // 추천: 성공률 75% 이상인 시나리오 중 가장 안정형
  const recommended = scored
    .filter(s => s.successRate >= 0.75)
    .sort((a, b) => {
      const order = { conservative: 0, balanced: 1, growth: 2, aggressive: 3 };
      return order[a.key] - order[b.key];
    })[0];

  // 가장 보수적인 것도 50% 미만이면 "조정 필요"
  const conservativeRate = results.conservative.mc.successRate;
  const aggressiveRate = results.aggressive.mc.successRate;

  let verdict;
  if (recommended) {
    verdict = {
      type: 'achievable',
      recommendedKey: recommended.key,
      message: `${results[recommended.key].scenario.name} 시나리오로 목표 달성 가능`,
    };
  } else if (aggressiveRate < 0.5) {
    verdict = {
      type: 'unreachable',
      recommendedKey: 'aggressive',
      message: '현재 계획으론 목표 달성이 어려움. 조정이 필요합니다',
    };
  } else {
    verdict = {
      type: 'aggressive_only',
      recommendedKey: 'aggressive',
      message: '성장형 이상의 공격적 운용이 필요합니다',
    };
  }

  return {
    ...all,
    verdict,
  };
}

/**
 * "조정 시나리오" 3가지 자동 계산
 * 1. 저축 늘리기 → 추가 월 저축액
 * 2. 은퇴 늦추기 → 추가 연수
 * 3. 노후 줄이기 → 줄여야 할 월 생활비
 */
export function calculateAdjustments(plan) {
  const targetSuccessRate = 0.80; // 균형형 기준 80% 이상

  // 1. 추가 저축 늘리기
  let extraMonthly = 0;
  let trialPlan = { ...plan, monthlyContrib: { ...plan.monthlyContrib } };
  for (let add = 0; add <= 200; add += 10) {
    trialPlan.monthlyContrib = {
      ...plan.monthlyContrib,
      pension: (plan.monthlyContrib?.pension || 0) + add * 0.5,
      irp: (plan.monthlyContrib?.irp || 0) + add * 0.3,
      savings: (plan.monthlyContrib?.savings || 0) + add * 0.2,
    };
    const acc = accumulateAssets(trialPlan);
    const mc = monteCarloSuccess(trialPlan, SCENARIOS.balanced, acc, 150);
    if (mc.successRate >= targetSuccessRate) {
      extraMonthly = add;
      break;
    }
  }

  // 2. 은퇴 늦추기
  let extraYears = 0;
  for (let add = 0; add <= 10; add++) {
    const trial = { ...plan, retireAge: plan.retireAge + add };
    const acc = accumulateAssets(trial);
    const mc = monteCarloSuccess(trial, SCENARIOS.balanced, acc, 150);
    if (mc.successRate >= targetSuccessRate) {
      extraYears = add;
      break;
    }
  }

  // 3. 노후 줄이기
  let reduceAmount = 0;
  for (let cut = 0; cut <= plan.monthlyNeed * 0.5; cut += 10) {
    const trial = { ...plan, monthlyNeed: plan.monthlyNeed - cut };
    const acc = accumulateAssets(trial);
    const mc = monteCarloSuccess(trial, SCENARIOS.balanced, acc, 150);
    if (mc.successRate >= targetSuccessRate) {
      reduceAmount = cut;
      break;
    }
  }

  return {
    extraMonthly: extraMonthly > 0 ? extraMonthly : null,
    extraYears: extraYears > 0 ? extraYears : null,
    reduceAmount: reduceAmount > 0 ? reduceAmount : null,
  };
}

// Formatting helpers
export function fmtMan(n) {
  if (!isFinite(n) || isNaN(n)) return '0';
  if (Math.abs(n) >= 10000) {
    return (n / 10000).toFixed(1) + '억';
  }
  return Math.round(n).toLocaleString() + '만';
}

export function fmtManNum(n) {
  if (!isFinite(n) || isNaN(n)) return '0';
  return Math.round(n).toLocaleString();
}

export function fmtPct(n, digits = 1) {
  return (n * 100).toFixed(digits) + '%';
}
