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
import AdminUsersPage from './pages/AdminUsersPage';
import AdminOverviewPage from './pages/AdminOverviewPage';
import AdminReportsPage from './pages/AdminReportsPage';
import PatrimonyPage from './pages/PatrimonyPage';
import HelpUsPage from './pages/HelpUsPage';
import ChoreographyPage from './pages/ChoreographyPage';
import MissionsPage from './pages/MissionsPage';
import SecretariaPage from './pages/SecretariaPage';
import MusicBankPage from './pages/MusicBankPage';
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
            <Route path="missoes" element={<MissionsPage />} />
            <Route path="coreografia" element={<ChoreographyPage />} />
            <Route path="lideres" element={<LeadersPage />} />
            <Route path="ajude-nos" element={<HelpUsPage />} />
            <Route path="secretaria" element={<SecretariaPage />} />
            <Route path="banco-de-musicas" element={<MusicBankPage />} />
            <Route path="relatorios" element={<ReportsPage />} />
            <Route path="patrimonio" element={<PatrimonyPage />} />
            <Route path="admin/visao-geral" element={<AdminOverviewPage />} />
            <Route path="admin/relatorios" element={<AdminReportsPage />} />
            <Route path="admin/relatorio-doacoes" element={<Navigate to="/app/admin/relatorios" replace />} />
            <Route path="admin/usuarios" element={<AdminUsersPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
