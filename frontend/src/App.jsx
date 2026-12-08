import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './state/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';
const AgentPanel = lazy(() => import('./pages/AgentPanel'));
export default function App() {
  const { role } = useAuth();
  return <><NavBar /><Routes>
    <Route path="/" element={<LoginPage />} />
    <Route path="/book" element={<ProtectedRoute><BookParcelPage /></ProtectedRoute>} />
    <Route path="/my-parcels" element={<ProtectedRoute><MyParcelsPage /></ProtectedRoute>} />
    <Route path="/agent" element={<ProtectedRoute>{role === 'agent' ? <Suspense fallback={<p>Loading agent tools…</p>}><AgentPanel /></Suspense> : <Navigate to="/my-parcels" replace />}</ProtectedRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></>;
}
