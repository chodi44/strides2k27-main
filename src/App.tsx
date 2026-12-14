import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FestivalProvider } from './context/FestivalContext';
import { HomePage } from './pages/HomePage';

const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const DesignerPage = lazy(() =>
  import('./pages/DesignerPage').then((m) => ({ default: m.DesignerPage }))
);
const LeadershipPage = lazy(() =>
  import('./pages/LeadershipPage').then((m) => ({ default: m.LeadershipPage }))
);
const RunnerPreviewPage = lazy(() =>
  import('./pages/RunnerPreviewPage').then((m) => ({ default: m.RunnerPreviewPage }))
);

export const App: React.FC = () => {
  return (
    <FestivalProvider>
      <BrowserRouter>
        <Suspense fallback={<div style={{ minHeight: '100vh', background: '#191b20' }} />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/leadership" element={<LeadershipPage />} />
            <Route path="/designer" element={<DesignerPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/runner-preview" element={<RunnerPreviewPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </FestivalProvider>
  );
};

export default App;
