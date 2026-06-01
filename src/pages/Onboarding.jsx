import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlanStore } from '../store/usePlanStore.js';
import { Button, NumberInput, Slider, Toggle, InfoNote } from '../components/UI.jsx';
import { getDefaultLifeExpectancy, DEFAULT_INFLATION } from '../data/defaults.js';
import './Onboarding.css';

export default function Onboarding() {
  const navigate = useNavigate();
  const plan = usePlanStore(s => s.plan);
  const updatePlan = usePlanStore(s => s.updatePlan);
  const updateAssets = usePlanStore(s => s.updateAssets);
  const setCurrentAge = usePlanStore(s => s.setCurrentAge);
  const completeOnboarding = usePlanStore(s => s.completeOnboarding);

  const [step, setStep] = useState(1);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const totalSteps = 3;
  const progress = (step / totalSteps) * 100;

  const next = () => {
    if (step < totalSteps) {
      setStep(step + 1);
      window.scrollTo(0, 0);
    } else {
      completeOnboarding();
      navigate('/scenarios');
    }
  };

  const prev = () => {
    if (step > 1) {
      setStep(step - 1);
      window.scrollTo(0, 0);
    } else {
      navigate('/landing');
    }
  };

  return (
    <div className="onboarding fade-in">
      <header className="onboard-header">
        <button className="back-btn" onClick={prev} aria-label="뒤로">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <div className="onboard-progress">
          <div className="progress-text">
            <span className="progress-step">Step {step}</span>
            <span className="progress-total">of {totalSteps}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </header>

      <main className="onboard-content">
        {step === 1 && <Step1 plan={plan} updatePlan={updatePlan} setCurrentAge={setCurrentAge}
                              showAdvanced={showAdvanced} setShowAdvanced={setShowAdvanced} />}
        {step === 2 && <Step2 plan={plan} updateAssets={updateAssets} updatePlan={updatePlan} />}
        {step === 3 && <Step3 plan={plan} updatePlan={updatePlan} />}
      </main>

      <footer className="onboard-footer">
        <Button variant="accent" size="xl" onClick={next}>
          {step === totalSteps ? '결과 보기' : '다음'}
        </Button>
      </footer>
    </div>
  );
}

function Step1({ plan, updatePlan, setCurrentAge, showAdvanced, setShowAdvanced }) {
  return (
    <div className="step">
      <div className="step-intro">
        <div className="step-emoji">👋</div>
        <h2 className="step-title">기본 정보부터요</h2>
        <p className="step-sub">노후 계획에 가장 중요한 두 가지: 나이와 목표 생활비</p>
      </div>

      <div className="input-stack">
        <NumberInput
          label="현재 나이"
          unit="세"
          value={plan.currentAge}
          onChange={setCurrentAge}
          min={20}
          max={75}
        />

        <div className="ipt-readonly">
          <div className="ipt-head">
            <label className="ipt-lbl">은퇴 나이</label>
            <span className="ipt-unit">고정</span>
          </div>
          <div className="ipt-val">60세</div>
          <div className="ipt-hint">한국 평균 은퇴연령 기준 고정. 시나리오에서 늦출 수 있어요</div>
        </div>

        <div className="ipt-readonly">
          <div className="ipt-head">
            <label className="ipt-lbl">기대수명</label>
            <span className="ipt-unit">자동</span>
          </div>
          <div className="ipt-val">{plan.lifeExpectancy}세</div>
          <div className="ipt-hint">통계청 생명표 + 보수적 여유. 아래에서 변경 가능</div>
        </div>
      </div>

      <div className="section">
        <Slider
          label="노후 월 생활비 목표 (현재가치)"
          value={plan.monthlyNeed}
          min={150}
          max={500}
          step={10}
          onChange={(v) => updatePlan({ monthlyNeed: v })}
          format={(v) => v + '만'}
        />
        <InfoNote>
          💡 <b>부부 적정 노후 생활비: 약 280만원</b> (국민연금공단 2023)<br/>
          <b>1인 적정: 약 180만원</b>. 의료비·여가 포함 기준이에요
        </InfoNote>
      </div>

      <div className="section">
        <Toggle
          label="고급 설정"
          description="기대수명·인플레이션 조정"
          checked={showAdvanced}
          onChange={setShowAdvanced}
        />

        {showAdvanced && (
          <div className="advanced-block">
            <NumberInput
              label="기대수명"
              unit="세"
              value={plan.lifeExpectancy}
              onChange={(v) => updatePlan({ lifeExpectancy: v })}
              min={70}
              max={110}
              hint="노후 계획은 보수적으로 90세 이상 권장"
            />
            <Slider
              label="인플레이션율"
              value={plan.inflation * 100}
              min={1}
              max={5}
              step={0.1}
              onChange={(v) => updatePlan({ inflation: v / 100 })}
              format={(v) => v.toFixed(1) + '%'}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function Step2({ plan, updateAssets, updatePlan }) {
  return (
    <div className="step">
      <div className="step-intro">
        <div className="step-emoji">💰</div>
        <h2 className="step-title">현재 자산을 알려주세요</h2>
        <p className="step-sub">모르면 0이나 비워두셔도 돼요. 나중에 업데이트 가능</p>
      </div>

      <div className="input-stack">
        <NumberInput
          label="연금저축 평가액"
          unit="만원"
          value={plan.assets.pension}
          onChange={(v) => updateAssets({ pension: v })}
          min={0}
          step={100}
          hint="세액공제 받는 연금저축 계좌의 현재 잔고"
        />

        <NumberInput
          label="IRP 평가액"
          unit="만원"
          value={plan.assets.irp}
          onChange={(v) => updateAssets({ irp: v })}
          min={0}
          step={100}
          hint="개인형 퇴직연금 (IRP) 계좌의 현재 잔고"
        />

        <NumberInput
          label="예적금"
          unit="만원"
          value={plan.assets.savings}
          onChange={(v) => updateAssets({ savings: v })}
          min={0}
          step={100}
          hint="은행 예적금 + 비상금"
        />

        <NumberInput
          label="일반 투자"
          unit="만원"
          value={plan.assets.investment}
          onChange={(v) => updateAssets({ investment: v })}
          min={0}
          step={100}
          hint="주식·펀드·ETF 등 일반 투자 계좌"
        />
      </div>

      <InfoNote>
        💡 부동산은 거주용이라면 포함하지 마세요. 노후 시 처분 계획이 있을 때만 일반 투자에 추가
      </InfoNote>
    </div>
  );
}

function Step3({ plan, updatePlan }) {
  return (
    <div className="step">
      <div className="step-intro">
        <div className="step-emoji">🏛️</div>
        <h2 className="step-title">미래에 받을 수입</h2>
        <p className="step-sub">퇴직금과 국민연금 — 노후 수입의 두 기둥</p>
      </div>

      <div className="input-stack">
        <NumberInput
          label="예상 퇴직금"
          unit="만원"
          value={plan.severance}
          onChange={(v) => updatePlan({ severance: v })}
          min={0}
          step={1000}
          hint="60세 은퇴 시 받을 예상 퇴직금 (현재가치 기준)"
        />

        <NumberInput
          label="국민연금 예상 월액"
          unit="만원"
          value={plan.npsMonthly}
          onChange={(v) => updatePlan({ npsMonthly: v })}
          min={0}
          step={5}
          hint="국민연금공단 사이트의 예상연금 모의계산 결과"
        />

        <div className="nps-link">
          <a
            href="https://www.nps.or.kr/jsppage/main.jsp"
            target="_blank"
            rel="noopener noreferrer"
            className="nps-link-btn"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
            국민연금공단에서 예상 연금 확인하기
          </a>
        </div>

        <NumberInput
          label="국민연금 수령 시작"
          unit="세"
          value={plan.npsStartAge}
          onChange={(v) => updatePlan({ npsStartAge: v })}
          min={60}
          max={70}
          hint="1969년생 이후 만 65세부터"
        />
      </div>

      <InfoNote type="warn">
        ⚠️ 모든 미래 금액은 <b>현재가치 기준</b>으로 입력하세요. 인플레이션은 자동 반영됩니다
      </InfoNote>
    </div>
  );
}
