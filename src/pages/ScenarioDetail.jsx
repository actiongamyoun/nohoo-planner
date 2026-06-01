import { useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, AreaChart, Area } from 'recharts';
import { fmtMan, fmtPct, fmtManNum } from '../lib/calc.js';
import { ASSET_RETURNS } from '../data/defaults.js';
import { Button, Badge, InfoNote } from '../components/UI.jsx';
import { exportAsImage } from '../lib/share.js';
import './ScenarioDetail.css';

export default function ScenarioDetail({ scenarioKey, result, plan, startingAssets, onClose }) {
  const { scenario, det, mc, blendedRatePension, blendedRateIrp } = result;
  const exportRef = useRef(null);

  const handleShare = async () => {
    if (!exportRef.current) return;
    try {
      await exportAsImage(exportRef.current, `nohoo-${scenarioKey}.png`);
    } catch (e) {
      alert('이미지 생성 실패: ' + e.message);
    }
  };

  // 차트 데이터
  const chartData = det.rows.map(r => ({
    age: r.age,
    total: Math.round(r.total / 100) / 100,  // 억 단위
    totalReal: Math.round(r.totalReal / 100) / 100,
    monthlyNeed: Math.round(r.monthlyNominal),
  }));

  // 자산배분 상세 (계좌별)
  const allocations = [
    { name: '연금저축', stock: scenario.pension.stock, bond: scenario.pension.bond, cash: scenario.pension.cash },
    { name: 'IRP', stock: scenario.irp.stock, bond: scenario.irp.bond, cash: scenario.irp.cash, note: 'IRP는 위험자산 70% 제한' },
    { name: '퇴직금 IRP', stock: scenario.severance.stock, bond: scenario.severance.bond, cash: scenario.severance.cash },
  ];

  // 월별 추천 납입 가이드 (현재 자산 기준 단순화)
  const guideContrib = {
    pension: scenarioKey === 'aggressive' ? 50 : 50,
    irp: 25,
    savings: scenarioKey === 'conservative' ? 30 : 15,
  };

  return (
    <div className="detail fade-in">
      <header className="detail-header">
        <button className="back-btn" onClick={onClose} aria-label="뒤로">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <div className="detail-title-block">
          <div className="detail-eyebrow">시나리오 상세</div>
          <div className="detail-title">
            <span className="detail-icon">{scenario.icon}</span>
            {scenario.name}
          </div>
        </div>
        <button className="back-btn" onClick={handleShare} aria-label="이미지 저장">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
            <polyline points="16 6 12 2 8 6"/>
            <line x1="12" y1="2" x2="12" y2="15"/>
          </svg>
        </button>
      </header>

      <div className="detail-content" ref={exportRef}>
        {/* 핵심 요약 */}
        <section className="detail-hero">
          <p className="detail-desc">{scenario.description}</p>
          <div className="detail-summary">
            <div className="ds-item">
              <div className="ds-label">성공률</div>
              <div className="ds-value">{Math.round(mc.successRate * 100)}%</div>
            </div>
            <div className="ds-divider" />
            <div className="ds-item">
              <div className="ds-label">예상 수익률</div>
              <div className="ds-value">{fmtPct(blendedRatePension, 1)}</div>
            </div>
            <div className="ds-divider" />
            <div className="ds-item">
              <div className="ds-label">위험도</div>
              <div className="ds-value">{scenario.risk}</div>
            </div>
          </div>
        </section>

        {/* 잔고 추이 차트 */}
        <section className="section">
          <div className="section-label">자산 추이 ({plan.retireAge}~{plan.lifeExpectancy}세)</div>
          <div className="chart-card">
            <div className="chart-legend">
              <div className="legend-item">
                <span className="legend-dot" style={{ background: 'var(--accent)' }} />
                명목 자산
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ background: 'var(--info)' }} />
                실질 가치 (현재가치)
              </div>
            </div>
            <div className="chart-wrap">
              <ResponsiveContainer>
                <LineChart data={chartData} margin={{ top: 10, right: 5, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="grad-total" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C8A876" stopOpacity={0.3}/>
                      <stop offset="100%" stopColor="#C8A876" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="age"
                    tickFormatter={(a) => a + '세'}
                    stroke="#8A7560"
                    tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    interval={Math.floor(chartData.length / 6)}
                  />
                  <YAxis
                    stroke="#8A7560"
                    tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    tickFormatter={(v) => v.toFixed(0) + '억'}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#FAF6EE',
                      border: '1px solid rgba(61,46,31,0.16)',
                      borderRadius: 8,
                      fontSize: 11,
                    }}
                    formatter={(v, name) => [v.toFixed(2) + '억', name === 'total' ? '명목' : '실질']}
                    labelFormatter={(a) => a + '세'}
                  />
                  <Line type="monotone" dataKey="total" stroke="#C8A876" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="totalReal" stroke="#5C7A8E" strokeWidth={2} strokeDasharray="4 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* 자산배분 상세 */}
        <section className="section">
          <div className="section-label">계좌별 자산배분 (60세 이후 인출기)</div>
          <div className="alloc-stack">
            {allocations.map((alloc) => (
              <div key={alloc.name} className="alloc-card">
                <div className="alloc-card-head">
                  <span className="alloc-card-name">{alloc.name}</span>
                  {alloc.note && <span className="alloc-card-note">{alloc.note}</span>}
                </div>
                <div className="alloc-bar-large">
                  <div className="alloc-seg seg-stock" style={{ flex: alloc.stock }}>
                    {alloc.stock > 8 ? alloc.stock : ''}
                  </div>
                  <div className="alloc-seg seg-bond" style={{ flex: alloc.bond }}>
                    {alloc.bond > 8 ? alloc.bond : ''}
                  </div>
                  <div className="alloc-seg seg-cash" style={{ flex: alloc.cash }}>
                    {alloc.cash > 8 ? alloc.cash : ''}
                  </div>
                </div>
                <div className="alloc-legend">
                  <div className="al-item">
                    <span className="al-dot" style={{ background: 'var(--asset-stock)' }} />
                    <span className="al-name">주식 ETF</span>
                    <span className="al-pct">{alloc.stock}%</span>
                  </div>
                  <div className="al-item">
                    <span className="al-dot" style={{ background: 'var(--asset-bond)' }} />
                    <span className="al-name">채권 ETF</span>
                    <span className="al-pct">{alloc.bond}%</span>
                  </div>
                  <div className="al-item">
                    <span className="al-dot" style={{ background: 'var(--asset-cash)' }} />
                    <span className="al-name">현금/MMF</span>
                    <span className="al-pct">{alloc.cash}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 자산군 가이드 */}
        <section className="section">
          <div className="section-label">자산군 카테고리 가이드</div>
          <div className="asset-guide">
            <div className="ag-item">
              <div className="ag-icon" style={{ background: 'var(--asset-stock)' }}>주식</div>
              <div className="ag-content">
                <div className="ag-name">{ASSET_RETURNS.stock.name}</div>
                <div className="ag-stats">
                  기대 수익 {fmtPct(ASSET_RETURNS.stock.mu, 0)} · 변동성 {fmtPct(ASSET_RETURNS.stock.sigma, 0)}
                </div>
              </div>
            </div>
            <div className="ag-item">
              <div className="ag-icon" style={{ background: 'var(--asset-bond)' }}>채권</div>
              <div className="ag-content">
                <div className="ag-name">{ASSET_RETURNS.bond.name}</div>
                <div className="ag-stats">
                  기대 수익 {fmtPct(ASSET_RETURNS.bond.mu, 0)} · 변동성 {fmtPct(ASSET_RETURNS.bond.sigma, 0)}
                </div>
              </div>
            </div>
            <div className="ag-item">
              <div className="ag-icon" style={{ background: 'var(--asset-cash)' }}>현금</div>
              <div className="ag-content">
                <div className="ag-name">{ASSET_RETURNS.cash.name}</div>
                <div className="ag-stats">
                  기대 수익 {fmtPct(ASSET_RETURNS.cash.mu, 0)} · 변동성 매우 낮음
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 매월 추천 납입 */}
        <section className="section">
          <div className="section-label">매월 추천 납입 (60세까지)</div>
          <div className="contrib-card">
            <div className="contrib-row">
              <span>연금저축</span>
              <span className="contrib-val">월 50만</span>
            </div>
            <div className="contrib-row">
              <span>IRP</span>
              <span className="contrib-val">월 25만</span>
            </div>
            <div className="contrib-divider" />
            <div className="contrib-row contrib-total">
              <span>월 합계 (세액공제 한도)</span>
              <span className="contrib-val">75만</span>
            </div>
            <div className="contrib-hint">
              💡 연 900만원 (월 75만) 세액공제 한도 활용 권장.
              연금저축 600만, IRP 300만이 일반적 권장 비율
            </div>
          </div>
        </section>

        {/* 리밸런싱 가이드 */}
        <section className="section">
          <div className="section-label">리밸런싱 가이드</div>
          <div className="rebal-card">
            <div className="rebal-item">
              <div className="rebal-period">매년 1월</div>
              <div className="rebal-action">자산 비중 점검 · 목표 비중에서 5%p 이상 벗어나면 리밸런싱</div>
            </div>
            <div className="rebal-item">
              <div className="rebal-period">55세</div>
              <div className="rebal-action">채권 비중 늘리기 시작 (글라이드패스 진입)</div>
            </div>
            <div className="rebal-item">
              <div className="rebal-period">60세 (은퇴 시)</div>
              <div className="rebal-action">퇴직금을 IRP로 수령 (세제 혜택). 인출 시작</div>
            </div>
            <div className="rebal-item">
              <div className="rebal-period">70세</div>
              <div className="rebal-action">주식 비중 30% 이하로 줄이기. 안정 위주</div>
            </div>
          </div>
        </section>

        {/* 결과 요약 */}
        <section className="section">
          <div className="section-label">{plan.lifeExpectancy}세 시점 잔고 분포</div>
          <div className="distrib-card">
            <div className="dist-row">
              <span>하위 10%</span>
              <span className="dist-val">{fmtMan(mc.p10End)}</span>
            </div>
            <div className="dist-row dist-median">
              <span>중앙값</span>
              <span className="dist-val">{fmtMan(mc.medianEnd)}</span>
            </div>
            <div className="dist-row">
              <span>상위 10%</span>
              <span className="dist-val">{fmtMan(mc.p90End)}</span>
            </div>
          </div>
        </section>

        <InfoNote type={mc.successRate >= 0.75 ? 'success' : mc.successRate >= 0.5 ? 'warn' : 'danger'}>
          {mc.successRate >= 0.85 && '✓ 매우 안전 — 추천할 만한 시나리오예요'}
          {mc.successRate >= 0.6 && mc.successRate < 0.85 && '⚠ 어느정도 안전 — 변동성을 감안하세요'}
          {mc.successRate < 0.6 && '⚠ 위험 — 다른 시나리오나 조정 검토 필요'}
        </InfoNote>
      </div>

      <footer className="detail-footer">
        <Button variant="primary" size="xl" onClick={onClose}>
          이 시나리오로 계획 확정
        </Button>
      </footer>
    </div>
  );
}
