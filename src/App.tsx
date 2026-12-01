import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FestivalProvider } from './context/FestivalContext';
import { HomePage } from './pages/HomePage';
import { AdminPage } from './pages/AdminPage';
import { RunnerPreviewPage } from './pages/RunnerPreviewPage';
import { LeadershipPage } from './pages/LeadershipPage';

export const App: React.FC = () => {
  return (
    <FestivalProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/leadership" element={<LeadershipPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/runner-preview" element={<RunnerPreviewPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </FestivalProvider>
  );
};

export default App;
