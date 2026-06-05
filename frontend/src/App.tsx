import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Layout from './components/layout/Layout';
import LoginPage from './components/auth/LoginPage';
import DashboardPage from './components/dashboard/DashboardPage';
import AlertsPage from './components/alerts/AlertsPage';
import MapPage from './components/map/MapPage';
import NLPPage from './components/nlp/NLPPage';
import PredictionsPage from './components/predict/PredictionsPage';
import WeatherPage from './components/weather/WeatherPage';
import CasesPage from './components/cases/CasesPage';
import ReportsPage from './components/reports/ReportsPage';
import DoctorPortal from './components/auth/DoctorPortal';
import ApprovalsPage from './components/admin/ApprovalsPage';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/doctor" element={<DoctorPortal />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="map" element={<MapPage />} />
        <Route path="nlp" element={<NLPPage />} />
        <Route path="predictions" element={<PredictionsPage />} />
        <Route path="weather" element={<WeatherPage />} />
        <Route path="cases" element={<CasesPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="approvals" element={<ApprovalsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
