// ─────────────────────────────────────────────
// nohoo-planner · State Management (Zustand)
// ─────────────────────────────────────────────

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  DEFAULT_RETIRE_AGE,
  DEFAULT_INFLATION,
  DEFAULT_MONTHLY_NEED,
  DEFAULT_NPS,
  DEFAULT_NPS_AGE,
  getDefaultLifeExpectancy,
  GUEST_EXAMPLE,
} from '../data/defaults.js';

const STORAGE_KEY = 'nohoo-planner.plan.v1';

const initialPlan = () => ({
  // 기본정보
  currentAge: 45,
  retireAge: DEFAULT_RETIRE_AGE,
  lifeExpectancy: getDefaultLifeExpectancy(45),
  inflation: DEFAULT_INFLATION,

  // 목표
  monthlyNeed: DEFAULT_MONTHLY_NEED,

  // 현재 자산 (만원)
  assets: {
    pension: 0,
    irp: 0,
    savings: 0,
    investment: 0,
  },

  // 미래 수입
  severance: 0,             // 예상 퇴직금 (만원, 현재가치)
  npsMonthly: DEFAULT_NPS,
  npsStartAge: DEFAULT_NPS_AGE,

  // 매월 추가 저축 (계산용 - 시나리오 가이드에서 추천값 사용)
  monthlyContrib: {
    pension: 50,
    irp: 25,
    savings: 0,
    investment: 0,
  },

  // 메타
  isGuest: false,
  onboarded: false,
  selectedScenario: null,
  createdAt: null,
  lastCheckedAt: null,

  // 진척도 추적
  history: [], // [{ date, assets: {...}, totalReal }]
});

export const usePlanStore = create(
  persist(
    (set, get) => ({
      plan: initialPlan(),

      // 전체 plan 업데이트
      setPlan: (newPlan) => set({ plan: newPlan }),

      // 부분 업데이트
      updatePlan: (updates) =>
        set((state) => ({
          plan: { ...state.plan, ...updates },
        })),

      // 자산 업데이트
      updateAssets: (assetUpdates) =>
        set((state) => ({
          plan: {
            ...state.plan,
            assets: { ...state.plan.assets, ...assetUpdates },
          },
        })),

      // 저축 추가액 업데이트
      updateContrib: (contribUpdates) =>
        set((state) => ({
          plan: {
            ...state.plan,
            monthlyContrib: { ...state.plan.monthlyContrib, ...contribUpdates },
          },
        })),

      // 나이 변경 시 기대수명 자동 조정
      setCurrentAge: (age) =>
        set((state) => ({
          plan: {
            ...state.plan,
            currentAge: age,
            lifeExpectancy: getDefaultLifeExpectancy(age),
          },
        })),

      // 게스트 모드 진입
      loadGuestExample: () =>
        set({
          plan: {
            ...initialPlan(),
            ...GUEST_EXAMPLE,
            onboarded: true,
          },
        }),

      // 온보딩 완료 처리
      completeOnboarding: () =>
        set((state) => ({
          plan: {
            ...state.plan,
            onboarded: true,
            isGuest: false,
            createdAt: state.plan.createdAt || new Date().toISOString(),
            lastCheckedAt: new Date().toISOString(),
          },
        })),

      // 시나리오 선택
      selectScenario: (scenarioKey) =>
        set((state) => ({
          plan: {
            ...state.plan,
            selectedScenario: scenarioKey,
            lastCheckedAt: new Date().toISOString(),
          },
        })),

      // 진척도 스냅샷 저장
      snapshotProgress: () => {
        const state = get();
        const total =
          (state.plan.assets.pension || 0) +
          (state.plan.assets.irp || 0) +
          (state.plan.assets.savings || 0) +
          (state.plan.assets.investment || 0);
        set({
          plan: {
            ...state.plan,
            history: [
              ...state.plan.history,
              {
                date: new Date().toISOString(),
                assets: { ...state.plan.assets },
                total,
              },
            ],
            lastCheckedAt: new Date().toISOString(),
          },
        });
      },

      // 진척도 기록 삭제
      removeSnapshot: (index) => {
        const state = get();
        set({
          plan: {
            ...state.plan,
            history: state.plan.history.filter((_, i) => i !== index),
          },
        });
      },

      // 전체 초기화
      reset: () => set({ plan: initialPlan() }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
    }
  )
);
