import { Navigate, Route, Routes, useOutletContext } from 'react-router-dom';
import { AppShell } from './components/AppShell.jsx';
import { RecoveryPage } from './pages/RecoveryPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RolePage, SessionLayout } from './components/SessionLayout.jsx';
import { ScalePage } from './pages/ScalePage.jsx';
import { PatioPage } from './pages/PatioPage.jsx';
import { PrivacyPage } from './components/PrivacyContent.jsx';
import { RegistryPage } from './pages/RegistryPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { StaffPage } from './pages/StaffPage.jsx';
import { AssociationPage } from './pages/AssociationPage.jsx';

function ProtectedPage({ role, children }) {
  const user = useOutletContext();
  return (
    <RolePage user={user} role={role}>
      {children}
    </RolePage>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/privacidade" element={<PrivacyPage />} />
      <Route path="/recuperar-acesso" element={<RecoveryPage />} />
      <Route path="/redefinir-senha" element={<RecoveryPage reset />} />
      <Route element={<SessionLayout Shell={AppShell} />}>
        <Route
          path="/caixa-associacao"
          element={
            <ProtectedPage role="ADMIN">
              <AssociationPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/equipe"
          element={
            <ProtectedPage role="ADMIN">
              <StaffPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedPage role="ADMIN">
              <DashboardPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/cadastros"
          element={
            <ProtectedPage role="ADMIN">
              <RegistryPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/patio"
          element={
            <ProtectedPage role="FISCAL">
              <PatioPage />
            </ProtectedPage>
          }
        />
        <Route
          path="/escala"
          element={
            <ProtectedPage role={['ADMIN', 'FISCAL']}>
              <ScalePage />
            </ProtectedPage>
          }
        />
        <Route path="/caixa" element={<Navigate to="/caixa-associacao" replace />} />
        <Route path="/perfil" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
