import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { usePlanStore } from './store/usePlanStore.js';
import BottomNav from './components/BottomNav.jsx';

import Landing from './pages/Landing.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Home from './pages/Home.jsx';
import Scenarios from './pages/Scenarios.jsx';
import Progress from './pages/Progress.jsx';
import Settings from './pages/Settings.jsx';

function AppShell() {
  const plan = usePlanStore(s => s.plan);
  const location = useLocation();

  // 랜딩과 온보딩에선 하단 탭 미표시
  const hideNavRoutes = ['/landing', '/onboarding'];
  const shouldShowNav = !hideNavRoutes.includes(location.pathname);

  return (
    <div className={`app-shell ${shouldShowNav ? 'with-nav' : ''}`} style={{
      paddingBottom: shouldShowNav ? '84px' : 0
    }}>
      <Routes>
        <Route path="/landing" element={<Landing />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route
          path="/"
          element={plan.onboarded ? <Home /> : <Navigate to="/landing" replace />}
        />
        <Route
          path="/scenarios"
          element={plan.onboarded ? <Scenarios /> : <Navigate to="/landing" replace />}
        />
        <Route
          path="/progress"
          element={plan.onboarded ? <Progress /> : <Navigate to="/landing" replace />}
        />
        <Route
          path="/settings"
          element={plan.onboarded ? <Settings /> : <Navigate to="/landing" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {shouldShowNav && <BottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
