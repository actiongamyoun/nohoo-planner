import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, Area, AreaChart } from 'recharts';
import { usePlanStore } from '../store/usePlanStore.js';
import { diagnose, calculateAdjustments, fmtMan, fmtPct } from '../lib/calc.js';
import { SCENARIOS } from '../data/defaults.js';
import { Button, Badge, InfoNote } from '../components/UI.jsx';
import ScenarioDetail from './ScenarioDetail.jsx';
import './Scenarios.css';

export default function Scenarios() {
  const navigate = useNavigate();
  const plan = usePlanStore(s => s.plan);
  const selectScenario = usePlanStore(s => s.selectScenario);

  const [activeScenario, setActiveScenario] = useState(null);

  if (!plan.onboarded) {
    if (typeof window !== 'undefined') {
      setTimeout(() => navigate('/landing'), 0);
    }
    return null;
  }

  const result = useMemo(() => diagnose(plan), [plan]);
  const adjustments = useMemo(() => {
    if (result.verdict.type === 'achievable') return null;
    return calculateAdjustments(plan);
  }, [plan, result.verdict.type]);

  const { results, verdict } = result;

  const selectAndOpen = (key) => {
    selectScenario(key);
    setActiveScenario(key);
  };

  if (activeScenario) {
    return (
      <ScenarioDetail
        scenarioKey={activeScenario}
        result={results[activeScenario]}
        plan={plan}
        startingAssets={result.startingAssets}
        onClose={() => setActiveScenario(null)}
      />
    );
  }

  return (
    <div className="scenarios fade-in">
      <header className="page-header">
        <div className="page-title">시나리오 비교</div>
        <div className="page-subtitle">4가지 운용 전략 · 성공률 비교</div>
      </header>

      <div className="page">
        {/* 진단 결과 */}
        <section className="verdict-section">
          <div className={`verdict-card verdict-${verdict.type}`}>
            <div className="verdict-icon">
              {verdict.type === 'achievable' ? '✓' :
               verdict.type === 'aggressive_only' ? '⚠' : '⚠'}
            </div>
            <div className="verdict-content">
              <div className="verdict-message">{verdict.message}</div>
              {verdict.type !== 'unreachable' && (
                <div className="verdict-action">
                  추천: <b>{results[verdict.recommendedKey].scenario.name}</b>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 시나리오 카드들 */}
        <section className="section">
          <div className="section-label">4가지 시나리오</div>
          <div className="scenario-grid">
            {Object.entries(SCENARIOS).map(([key, scenario]) => {
              const r = results[key];
              const isRecommended = key === verdict.recommendedKey;
              return (
                <ScenarioCard
                  key={key}
                  scenarioKey={key}
                  scenario={scenario}
                  result={r}
                  isRecommended={isRecommended}
                  isSelected={plan.selectedScenario === key}
                  onClick={() => selectAndOpen(key)}
                />
              );
            })}
          </div>
        </section>

        {/* 조정 시나리오 (필요한 경우) */}
        {adjustments && (
          <section className="section">
            <div className="section-label">목표 달성을 위한 조정</div>
            <div className="adjustments-card">
              {adjustments.extraMonthly && (
                <div className="adj-item">
                  <div className="adj-icon">💰</div>
                  <div className="adj-content">
                    <div className="adj-title">매월 추가 저축</div>
                    <div className="adj-desc">
                      현재보다 <b>월 {adjustments.extraMonthly}만원</b> 더 저축하면 균형형으로 달성 가능
                    </div>
                  </div>
                </div>
              )}
              {adjustments.extraYears && (
                <div className="adj-item">
                  <div className="adj-icon">⏰</div>
                  <div className="adj-content">
                    <div className="adj-title">은퇴 늦추기</div>
                    <div className="adj-desc">
                      은퇴를 <b>{adjustments.extraYears}년</b> 늦추면 균형형으로 달성 가능
                    </div>
                  </div>
                </div>
              )}
              {adjustments.reduceAmount && (
                <div className="adj-item">
                  <div className="adj-icon">✂️</div>
                  <div className="adj-content">
                    <div className="adj-title">생활비 줄이기</div>
                    <div className="adj-desc">
                      월 생활비를 <b>{adjustments.reduceAmount}만원</b> 줄여 {plan.monthlyNeed - adjustments.reduceAmount}만원으로 잡으면 달성 가능
                    </div>
                  </div>
                </div>
              )}
              {!adjustments.extraMonthly && !adjustments.extraYears && !adjustments.reduceAmount && (
                <div className="adj-item">
                  <div className="adj-icon">🤔</div>
                  <div className="adj-content">
                    <div className="adj-title">조합이 필요해요</div>
                    <div className="adj-desc">
                      단일 조정으론 부족해요. 여러 조정 조합 + 공격적 운용 검토 필요
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 안내 */}
        <InfoNote>
          💡 시나리오를 <b>탭하면 상세</b> 자산배분과 실행 가이드를 볼 수 있어요
        </InfoNote>
      </div>
    </div>
  );
}

function ScenarioCard({ scenarioKey, scenario, result, isRecommended, isSelected, onClick }) {
  const successPct = Math.round(result.mc.successRate * 100);
  const successColor =
    successPct >= 85 ? 'success' :
    successPct >= 60 ? 'warn' : 'danger';

  return (
    <div
      className={`scenario-card ${isSelected ? 'selected' : ''} ${isRecommended ? 'recommended' : ''}`}
      onClick={onClick}
      style={{ borderColor: isSelected ? scenario.color : undefined }}
    >
      {isRecommended && <div className="rec-tag">추천</div>}
      <div className="sc-head">
        <span className="sc-icon">{scenario.icon}</span>
        <div className="sc-info">
          <div className="sc-name">{scenario.name}</div>
          <div className="sc-desc">{scenario.description}</div>
        </div>
      </div>

      <div className="sc-success">
        <div className="sc-success-bar">
          <div
            className="sc-success-fill"
            style={{
              width: `${successPct}%`,
              background:
                successColor === 'success' ? 'var(--success)' :
                successColor === 'warn' ? 'var(--warn)' : 'var(--danger)'
            }}
          />
        </div>
        <div className="sc-success-text">
          <span className={`sc-pct sc-pct-${successColor}`}>{successPct}%</span>
          <span className="sc-pct-label">성공률</span>
        </div>
      </div>

      <div className="sc-stats">
        <div className="sc-stat">
          <div className="sc-stat-label">예상 수익률</div>
          <div className="sc-stat-value">{fmtPct(result.blendedRatePension, 1)}</div>
        </div>
        <div className="sc-stat">
          <div className="sc-stat-label">위험도</div>
          <div className="sc-stat-value">{scenario.risk}</div>
        </div>
      </div>

      <div className="sc-allocation">
        <div
          className="sc-alloc-bar"
          style={{ '--stock': `${scenario.pension.stock}%`, '--bond': `${scenario.pension.bond}%` }}
        >
          <div className="alloc-seg seg-stock" style={{ flex: scenario.pension.stock }}>
            {scenario.pension.stock > 12 ? `주식 ${scenario.pension.stock}` : ''}
          </div>
          <div className="alloc-seg seg-bond" style={{ flex: scenario.pension.bond }}>
            {scenario.pension.bond > 12 ? `채권 ${scenario.pension.bond}` : ''}
          </div>
          <div className="alloc-seg seg-cash" style={{ flex: scenario.pension.cash }}>
            {scenario.pension.cash > 12 ? `현금 ${scenario.pension.cash}` : ''}
          </div>
        </div>
      </div>

      <div className="sc-cta">상세 보기 →</div>
    </div>
  );
}
