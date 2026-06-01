import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlanStore } from '../store/usePlanStore.js';
import { diagnose, fmtMan, fmtPct } from '../lib/calc.js';
import { SCENARIOS } from '../data/defaults.js';
import { Button, Badge, ProgressBar, InfoNote } from '../components/UI.jsx';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();
  const plan = usePlanStore(s => s.plan);

  // 온보딩 미완료면 랜딩으로
  if (!plan.onboarded) {
    return <RedirectToLanding navigate={navigate} />;
  }

  const result = useMemo(() => diagnose(plan), [plan]);
  const { startingAssets, results, verdict } = result;
  const selectedKey = plan.selectedScenario || verdict.recommendedKey || 'balanced';
  const selected = results[selectedKey];
  const yearsToRetire = plan.retireAge - plan.currentAge;

  const totalAssets =
    (plan.assets.pension || 0) +
    (plan.assets.irp || 0) +
    (plan.assets.savings || 0) +
    (plan.assets.investment || 0);

  // 마지막 점검일 계산
  const lastChecked = plan.lastCheckedAt ? new Date(plan.lastCheckedAt) : null;
  const daysSinceCheck = lastChecked
    ? Math.floor((Date.now() - lastChecked.getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  return (
    <div className="home fade-in">
      <header className="home-header">
        <div>
          <div className="home-greeting">{plan.isGuest ? '예시 둘러보기' : '내 노후 계획'}</div>
          <h1 className="home-title">
            {verdict.type === 'achievable' ? '✓ 달성 가능' :
             verdict.type === 'aggressive_only' ? '⚠ 공격적 운용 필요' :
             '⚠ 조정 필요'}
          </h1>
          {!plan.isGuest && (
            <div className="home-meta">
              {lastChecked && `${daysSinceCheck}일 전 점검`}
            </div>
          )}
        </div>
        {plan.isGuest && (
          <div className="guest-badge">예시</div>
        )}
      </header>

      <main className="home-content">
        {/* 핵심 메시지 카드 */}
        <section className="hero-card">
          <div className="hero-label">은퇴 후 월 생활비 목표</div>
          <div className="hero-value">
            {plan.monthlyNeed}<span className="hero-unit">만원 / 월</span>
          </div>
          <div className="hero-meta">
            <span>현재 {plan.currentAge}세</span>
            <span className="hero-divider">·</span>
            <span>은퇴까지 {yearsToRetire}년</span>
            <span className="hero-divider">·</span>
            <span>{plan.lifeExpectancy}세까지</span>
          </div>
        </section>

        {/* 추천 시나리오 카드 */}
        <section className="section">
          <div className="section-label">추천 시나리오</div>
          <div
            className="recommend-card"
            style={{ borderColor: selected.scenario.color }}
            onClick={() => navigate('/scenarios')}
          >
            <div className="recommend-head">
              <div className="recommend-icon">{selected.scenario.icon}</div>
              <div className="recommend-info">
                <div className="recommend-name">{selected.scenario.name}</div>
                <div className="recommend-desc">{selected.scenario.description}</div>
              </div>
              <Badge variant={
                selected.mc.successRate >= 0.85 ? 'success' :
                selected.mc.successRate >= 0.6 ? 'warn' : 'danger'
              }>
                {Math.round(selected.mc.successRate * 100)}%
              </Badge>
            </div>
            <div className="recommend-stats">
              <div className="recommend-stat">
                <div className="rs-label">예상 수익률</div>
                <div className="rs-value">{fmtPct(selected.blendedRatePension, 1)}</div>
              </div>
              <div className="recommend-stat">
                <div className="rs-label">85세 잔고 (중앙값)</div>
                <div className="rs-value">{fmtMan(selected.mc.medianEnd)}</div>
              </div>
            </div>
            <div className="recommend-bottom">자세히 보기 →</div>
          </div>
        </section>

        {/* 현재 자산 카드 */}
        <section className="section">
          <div className="section-label">현재 자산</div>
          <div className="assets-card">
            <div className="assets-total">
              <div className="assets-total-label">총 자산</div>
              <div className="assets-total-value">{fmtMan(totalAssets)}</div>
            </div>
            <div className="assets-breakdown">
              <AssetRow
                label="연금저축"
                value={plan.assets.pension}
                color="var(--asset-stock)"
                total={totalAssets}
              />
              <AssetRow
                label="IRP"
                value={plan.assets.irp}
                color="var(--asset-bond)"
                total={totalAssets}
              />
              <AssetRow
                label="예적금"
                value={plan.assets.savings}
                color="var(--asset-cash)"
                total={totalAssets}
              />
              <AssetRow
                label="일반 투자"
                value={plan.assets.investment}
                color="var(--asset-real)"
                total={totalAssets}
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/progress')}
              style={{ width: '100%', marginTop: '8px' }}
            >
              자산 업데이트 →
            </Button>
          </div>
        </section>

        {/* 60세 시점 예상 */}
        <section className="section">
          <div className="section-label">60세 시점 예상 자산</div>
          <div className="forecast-card">
            <div className="forecast-row">
              <span>연금저축</span>
              <span className="forecast-val">{fmtMan(startingAssets.pension)}</span>
            </div>
            <div className="forecast-row">
              <span>IRP</span>
              <span className="forecast-val">{fmtMan(startingAssets.irp)}</span>
            </div>
            <div className="forecast-row">
              <span>예적금</span>
              <span className="forecast-val">{fmtMan(startingAssets.savings)}</span>
            </div>
            <div className="forecast-row">
              <span>일반 투자</span>
              <span className="forecast-val">{fmtMan(startingAssets.investment)}</span>
            </div>
            <div className="forecast-divider" />
            <div className="forecast-row forecast-total">
              <span>합계</span>
              <span className="forecast-val">{fmtMan(startingAssets.total)}</span>
            </div>
            <div className="forecast-hint">
              💡 매월 추가 저축 + 연 8% (연금저축) / 6.8% (IRP) 수익 가정
            </div>
          </div>
        </section>

        {/* 빠른 액션 */}
        <section className="section quick-actions">
          <Button variant="secondary" size="md" onClick={() => navigate('/scenarios')}>
            <span style={{ marginRight: 6 }}>📋</span>
            모든 시나리오 비교
          </Button>
          <Button variant="secondary" size="md" onClick={() => navigate('/progress')}>
            <span style={{ marginRight: 6 }}>📈</span>
            진척도 확인
          </Button>
        </section>

        {/* 면책 */}
        <div className="disclaimer">
          본 도구는 참고용 시뮬레이션입니다. 실제 투자는 본인 책임이며,
          중요한 결정은 전문가 상담을 권장합니다.
        </div>
      </main>
    </div>
  );
}

function AssetRow({ label, value, color, total }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="asset-row">
      <div className="asset-info">
        <div className="asset-dot" style={{ background: color }} />
        <span className="asset-name">{label}</span>
      </div>
      <div className="asset-vals">
        <span className="asset-pct">{pct.toFixed(0)}%</span>
        <span className="asset-amount">{fmtMan(value)}</span>
      </div>
    </div>
  );
}

function RedirectToLanding({ navigate }) {
  // useEffect를 안 쓰는 안전한 즉시 리다이렉트
  if (typeof window !== 'undefined') {
    setTimeout(() => navigate('/landing'), 0);
  }
  return null;
}
