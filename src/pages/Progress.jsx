import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { usePlanStore } from '../store/usePlanStore.js';
import { fmtMan, fmtManNum } from '../lib/calc.js';
import { Button, NumberInput, Badge, InfoNote } from '../components/UI.jsx';
import './Progress.css';

export default function Progress() {
  const navigate = useNavigate();
  const plan = usePlanStore(s => s.plan);
  const updateAssets = usePlanStore(s => s.updateAssets);
  const snapshotProgress = usePlanStore(s => s.snapshotProgress);
  const removeSnapshot = usePlanStore(s => s.removeSnapshot);

  const [editMode, setEditMode] = useState(false);
  const [editValues, setEditValues] = useState({
    pension: plan.assets.pension,
    irp: plan.assets.irp,
    savings: plan.assets.savings,
    investment: plan.assets.investment,
  });

  if (!plan.onboarded) {
    if (typeof window !== 'undefined') {
      setTimeout(() => navigate('/landing'), 0);
    }
    return null;
  }

  const totalCurrent =
    (plan.assets.pension || 0) +
    (plan.assets.irp || 0) +
    (plan.assets.savings || 0) +
    (plan.assets.investment || 0);

  const history = plan.history || [];
  const initialTotal = history[0]?.total || totalCurrent;
  const growth = totalCurrent - initialTotal;
  const growthPct = initialTotal > 0 ? ((growth / initialTotal) * 100) : 0;

  // 차트 데이터 (시작점 + 모든 스냅샷 + 현재)
  const chartData = useMemo(() => {
    const points = [];
    if (history.length > 0) {
      history.forEach(h => {
        points.push({
          date: new Date(h.date).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' }),
          dateRaw: h.date,
          total: Math.round(h.total),
        });
      });
    }
    // 현재값을 마지막으로 (스냅샷에 없을 수도 있음)
    if (history.length === 0 || history[history.length - 1].total !== totalCurrent) {
      points.push({
        date: '현재',
        dateRaw: new Date().toISOString(),
        total: Math.round(totalCurrent),
      });
    }
    return points;
  }, [history, totalCurrent]);

  const handleSave = () => {
    updateAssets(editValues);
    setEditMode(false);
  };

  const handleSnapshot = () => {
    snapshotProgress();
  };

  const lastSnap = history[history.length - 1];
  const daysSinceSnap = lastSnap
    ? Math.floor((Date.now() - new Date(lastSnap.date).getTime()) / (1000 * 60 * 60 * 24))
    : null;
  const shouldRemind = daysSinceSnap === null || daysSinceSnap >= 180;

  return (
    <div className="progress-page fade-in">
      <header className="page-header">
        <div className="page-title">진척도</div>
        <div className="page-subtitle">자산 변화 추적 · 정기 점검</div>
      </header>

      <div className="page">
        {/* 현재 자산 요약 */}
        <section className="section">
          <div className="section-label">현재 자산</div>
          <div className="progress-hero">
            <div className="ph-total">{fmtMan(totalCurrent)}</div>
            <div className="ph-label">총 자산</div>
            {history.length > 0 && (
              <div className={`ph-growth ${growth >= 0 ? 'positive' : 'negative'}`}>
                {growth >= 0 ? '↑' : '↓'} {fmtMan(Math.abs(growth))} ({growth >= 0 ? '+' : ''}{growthPct.toFixed(1)}%)
                <span className="ph-period">전체 기간</span>
              </div>
            )}
          </div>
        </section>

        {/* 차트 */}
        {chartData.length >= 2 && (
          <section className="section">
            <div className="section-label">변화 추이</div>
            <div className="chart-card">
              <div className="chart-wrap">
                <ResponsiveContainer>
                  <LineChart data={chartData} margin={{ top: 10, right: 5, left: -10, bottom: 0 }}>
                    <XAxis
                      dataKey="date"
                      stroke="#8A7560"
                      tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    />
                    <YAxis
                      stroke="#8A7560"
                      tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
                      tickFormatter={(v) => v >= 10000 ? (v / 10000).toFixed(1) + '억' : v + '만'}
                    />
                    <Tooltip
                      contentStyle={{
                        background: '#FAF6EE',
                        border: '1px solid rgba(61,46,31,0.16)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      formatter={(v) => [fmtMan(v), '총자산']}
                    />
                    <Line
                      type="monotone"
                      dataKey="total"
                      stroke="#8B6F47"
                      strokeWidth={2.5}
                      dot={{ fill: '#8B6F47', r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        )}

        {/* 자산 업데이트 */}
        <section className="section">
          <div className="section-label">자산 업데이트</div>

          {!editMode ? (
            <div className="assets-list">
              {[
                ['pension', '연금저축', 'var(--asset-stock)'],
                ['irp', 'IRP', 'var(--asset-bond)'],
                ['savings', '예적금', 'var(--asset-cash)'],
                ['investment', '일반 투자', 'var(--asset-real)'],
              ].map(([key, label, color]) => (
                <div key={key} className="asset-row-large">
                  <div className="arl-info">
                    <span className="arl-dot" style={{ background: color }} />
                    <span className="arl-name">{label}</span>
                  </div>
                  <span className="arl-amount">{fmtMan(plan.assets[key])}</span>
                </div>
              ))}
              <Button variant="secondary" onClick={() => setEditMode(true)} style={{ width: '100%', marginTop: 8 }}>
                ✏️ 평가액 업데이트
              </Button>
            </div>
          ) : (
            <div className="assets-edit">
              <NumberInput
                label="연금저축"
                unit="만원"
                value={editValues.pension}
                onChange={(v) => setEditValues({ ...editValues, pension: v })}
                step={100}
              />
              <NumberInput
                label="IRP"
                unit="만원"
                value={editValues.irp}
                onChange={(v) => setEditValues({ ...editValues, irp: v })}
                step={100}
              />
              <NumberInput
                label="예적금"
                unit="만원"
                value={editValues.savings}
                onChange={(v) => setEditValues({ ...editValues, savings: v })}
                step={100}
              />
              <NumberInput
                label="일반 투자"
                unit="만원"
                value={editValues.investment}
                onChange={(v) => setEditValues({ ...editValues, investment: v })}
                step={100}
              />
              <div className="edit-actions">
                <Button variant="ghost" onClick={() => { setEditMode(false); setEditValues(plan.assets); }}>
                  취소
                </Button>
                <Button variant="primary" onClick={handleSave} style={{ flex: 1 }}>
                  저장
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* 점검 알림 */}
        {!editMode && (
          <section className="section">
            <div className="section-label">정기 점검</div>
            <div className={`reminder-card ${shouldRemind ? 'urgent' : ''}`}>
              <div className="reminder-icon">{shouldRemind ? '🔔' : '✓'}</div>
              <div className="reminder-content">
                <div className="reminder-title">
                  {shouldRemind ? '점검할 시점이에요' : '점검 완료 상태'}
                </div>
                <div className="reminder-desc">
                  {daysSinceSnap === null
                    ? '처음 점검을 기록해보세요'
                    : `마지막 기록: ${daysSinceSnap}일 전`}
                </div>
              </div>
              <Button variant="primary" size="sm" onClick={handleSnapshot}>
                지금 기록
              </Button>
            </div>
          </section>
        )}

        {/* 기록 히스토리 */}
        {history.length > 0 && (
          <section className="section">
            <div className="section-label">점검 기록 ({history.length}회)</div>
            <div className="history-list">
              {[...history].reverse().map((snap, idx) => {
                const realIdx = history.length - 1 - idx;
                const prev = history[realIdx - 1];
                const change = prev ? snap.total - prev.total : 0;
                return (
                  <div key={snap.date} className="history-item">
                    <div className="hi-date">
                      {new Date(snap.date).toLocaleDateString('ko-KR', {
                        year: 'numeric', month: 'short', day: 'numeric',
                      })}
                    </div>
                    <div className="hi-amount">{fmtMan(snap.total)}</div>
                    {prev && (
                      <div className={`hi-change ${change >= 0 ? 'pos' : 'neg'}`}>
                        {change >= 0 ? '+' : ''}{fmtMan(change)}
                      </div>
                    )}
                    <button
                      className="hi-delete"
                      onClick={() => {
                        if (confirm('이 기록을 삭제할까요?')) removeSnapshot(realIdx);
                      }}
                      aria-label="삭제"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <InfoNote>
          💡 6개월에 한 번씩 자산 평가액만 업데이트해도 변화를 추적할 수 있어요.
          노후 계획은 자주 점검할 필요가 없어요.
        </InfoNote>
      </div>
    </div>
  );
}
