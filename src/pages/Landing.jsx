import { useNavigate } from 'react-router-dom';
import { usePlanStore } from '../store/usePlanStore.js';
import { Button } from '../components/UI.jsx';
import './Landing.css';

export default function Landing() {
  const navigate = useNavigate();
  const loadGuestExample = usePlanStore(s => s.loadGuestExample);

  const startGuest = () => {
    loadGuestExample();
    navigate('/');
  };

  const startPlan = () => {
    navigate('/onboarding');
  };

  return (
    <div className="landing fade-in">
      <div className="landing-hero">
        <div className="landing-badge">노후 플래너</div>
        <h1 className="landing-title">
          60세 이후,<br/>
          <span className="title-accent">월 얼마로 살 수 있을까?</span>
        </h1>
        <p className="landing-sub">
          입력 4개로 시작하는 노후 계획.<br/>
          시나리오별 자산배분과 진척도를 추적합니다.
        </p>

        <div className="landing-illustration">
          <svg viewBox="0 0 200 140" xmlns="http://www.w3.org/2000/svg">
            {/* 베이지 톤 일러스트 - 단순한 그래프와 시간 */}
            <defs>
              <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E8D4B0" stopOpacity="0.4"/>
                <stop offset="100%" stopColor="#C8A876" stopOpacity="0.1"/>
              </linearGradient>
              <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#8B6F47"/>
                <stop offset="100%" stopColor="#C8A876"/>
              </linearGradient>
            </defs>
            <rect x="20" y="20" width="160" height="100" rx="12" fill="url(#bgGrad)"/>
            <path
              d="M 30 100 Q 60 80, 80 70 T 130 40 T 170 30"
              stroke="url(#lineGrad)"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
            />
            <circle cx="30" cy="100" r="4" fill="#8B6F47"/>
            <circle cx="170" cy="30" r="6" fill="#8B6F47"/>
            <text x="22" y="118" fontSize="8" fill="#8A7560" fontFamily="monospace">현재</text>
            <text x="160" y="20" fontSize="8" fill="#8A7560" fontFamily="monospace">은퇴</text>
          </svg>
        </div>
      </div>

      <div className="landing-features">
        <div className="feature">
          <div className="feature-icon">🎯</div>
          <div>
            <div className="feature-title">목표부터 거꾸로</div>
            <div className="feature-desc">월 생활비 → 필요 수익률 계산</div>
          </div>
        </div>
        <div className="feature">
          <div className="feature-icon">📋</div>
          <div>
            <div className="feature-title">4가지 시나리오</div>
            <div className="feature-desc">안정형 · 균형형 · 성장형 · 공격형</div>
          </div>
        </div>
        <div className="feature">
          <div className="feature-icon">📈</div>
          <div>
            <div className="feature-title">진척도 추적</div>
            <div className="feature-desc">자산 업데이트 → 변화 그래프</div>
          </div>
        </div>
      </div>

      <div className="landing-actions">
        <Button variant="accent" size="xl" onClick={startPlan}>
          내 계획 만들기
        </Button>
        <button className="btn-text" onClick={startGuest}>
          예시로 둘러보기 →
        </button>
      </div>

      <div className="landing-foot">
        <p>
          📱 데이터는 100% 브라우저에만 저장됩니다<br/>
          서버로 전송되지 않으며, 회원가입도 없어요
        </p>
      </div>
    </div>
  );
}
