import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Home from './pages/Home';
import AppLayout from './pages/AppLayout';
import CalendarPage from './pages/CalendarPage';
import SchedulePage from './pages/SchedulePage';
import AboutPage from './pages/AboutPage';
import SocialPage from './pages/SocialPage';
import CellsPage from './pages/CellsPage';
import LeadersPage from './pages/LeadersPage';
import ReportsPage from './pages/ReportsPage';
import './church.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Navigate to="calendario" replace />} />
            <Route path="calendario" element={<CalendarPage />} />
            <Route path="escala" element={<SchedulePage />} />
            <Route path="conheca" element={<AboutPage />} />
            <Route path="acao-social" element={<SocialPage />} />
            <Route path="celulas" element={<CellsPage />} />
            <Route path="lideres" element={<LeadersPage />} />
            <Route path="relatorios" element={<ReportsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
