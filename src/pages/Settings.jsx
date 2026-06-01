import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlanStore } from '../store/usePlanStore.js';
import { Button, InfoNote } from '../components/UI.jsx';
import { exportPlanAsJson, importPlanFromJson } from '../lib/share.js';
import './Settings.css';

export default function Settings() {
  const navigate = useNavigate();
  const plan = usePlanStore(s => s.plan);
  const setPlan = usePlanStore(s => s.setPlan);
  const reset = usePlanStore(s => s.reset);
  const fileInputRef = useRef(null);

  const handleExport = () => {
    try {
      exportPlanAsJson(plan);
    } catch (e) {
      alert('내보내기 실패: ' + e.message);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importPlanFromJson(file);
      if (confirm('현재 계획을 덮어쓸까요? 기존 데이터는 사라집니다.')) {
        setPlan({ ...imported, onboarded: true });
        alert('가져오기 완료!');
      }
    } catch (err) {
      alert('가져오기 실패: ' + err.message);
    }
    e.target.value = '';
  };

  const handleReset = () => {
    if (confirm('정말로 모든 데이터를 초기화할까요?\n복구할 수 없습니다.')) {
      if (confirm('마지막 확인 — 정말 초기화하시겠어요?')) {
        reset();
        navigate('/landing');
      }
    }
  };

  const handleRestart = () => {
    navigate('/onboarding');
  };

  return (
    <div className="settings fade-in">
      <header className="page-header">
        <div className="page-title">설정</div>
        <div className="page-subtitle">데이터 관리 · 정보</div>
      </header>

      <div className="page">
        {/* 데이터 관리 */}
        <section className="section">
          <div className="section-label">데이터 관리</div>
          <div className="settings-list">
            <button className="settings-row" onClick={handleRestart}>
              <span className="sr-icon">✏️</span>
              <div className="sr-content">
                <div className="sr-name">기본 정보 다시 입력</div>
                <div className="sr-desc">나이·생활비·자산 처음부터 입력</div>
              </div>
              <span className="sr-arrow">→</span>
            </button>

            <button className="settings-row" onClick={handleExport}>
              <span className="sr-icon">📤</span>
              <div className="sr-content">
                <div className="sr-name">계획 내보내기</div>
                <div className="sr-desc">JSON 파일로 저장 (다른 기기로 옮길 때)</div>
              </div>
              <span className="sr-arrow">→</span>
            </button>

            <button className="settings-row" onClick={handleImportClick}>
              <span className="sr-icon">📥</span>
              <div className="sr-content">
                <div className="sr-name">계획 불러오기</div>
                <div className="sr-desc">JSON 파일에서 복원</div>
              </div>
              <span className="sr-arrow">→</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportFile}
              style={{ display: 'none' }}
            />

            <button className="settings-row danger" onClick={handleReset}>
              <span className="sr-icon">🗑️</span>
              <div className="sr-content">
                <div className="sr-name">모든 데이터 초기화</div>
                <div className="sr-desc">복구할 수 없습니다</div>
              </div>
              <span className="sr-arrow">→</span>
            </button>
          </div>
        </section>

        {/* 정보 */}
        <section className="section">
          <div className="section-label">정보</div>
          <div className="info-card">
            <div className="info-row">
              <span className="info-label">앱 이름</span>
              <span className="info-value">노후 플래너 (nohoo-planner)</span>
            </div>
            <div className="info-row">
              <span className="info-label">버전</span>
              <span className="info-value">v1.0.0</span>
            </div>
            <div className="info-row">
              <span className="info-label">데이터 저장</span>
              <span className="info-value">로컬 브라우저 (서버 전송 X)</span>
            </div>
            <div className="info-row">
              <span className="info-label">데이터 정책</span>
              <span className="info-value">회원가입 없음 · 광고 없음</span>
            </div>
          </div>
        </section>

        {/* 계산 가정 */}
        <section className="section">
          <div className="section-label">계산 가정</div>
          <div className="info-card">
            <div className="info-row">
              <span className="info-label">주식 기대수익</span>
              <span className="info-value">연 8% (σ 18%)</span>
            </div>
            <div className="info-row">
              <span className="info-label">채권 기대수익</span>
              <span className="info-value">연 4% (σ 6%)</span>
            </div>
            <div className="info-row">
              <span className="info-label">현금 기대수익</span>
              <span className="info-value">연 3% (σ 1%)</span>
            </div>
            <div className="info-row">
              <span className="info-label">IRP 위험자산 한도</span>
              <span className="info-value">70%</span>
            </div>
            <div className="info-row">
              <span className="info-label">기본 인플레이션</span>
              <span className="info-value">연 2.5%</span>
            </div>
            <div className="info-row">
              <span className="info-label">몬테카를로 시뮬</span>
              <span className="info-value">300회 / 시나리오</span>
            </div>
          </div>
        </section>

        {/* 면책 */}
        <section className="section">
          <div className="section-label">면책 조항</div>
          <InfoNote type="warn">
            <b>본 앱은 참고용 시뮬레이션 도구입니다.</b><br/><br/>
            • 모든 수익률 가정은 역사적 평균을 기반으로 한 추정치이며, 실제 결과와 다를 수 있습니다<br/>
            • 본 앱은 투자 자문이 아니며, 어떤 금융 상품도 추천하지 않습니다<br/>
            • 실제 노후 계획 수립 시 세무사·재무 설계사 등 전문가 상담을 권장합니다<br/>
            • 사용자의 의사결정에 대한 책임은 사용자 본인에게 있습니다
          </InfoNote>
        </section>

        <section className="section">
          <div className="footer-credit">
            <div className="credit-title">노후 플래너</div>
            <div className="credit-desc">
              내 노후를 직접 계획하는 도구
            </div>
            <div className="credit-meta">
              데이터는 100% 이 기기에만 저장됩니다
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
