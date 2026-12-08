import { Navigate } from 'react-router-dom';
import { useAuth } from '../state/AuthContext';
export default function ProtectedRoute({ children }) { return useAuth().token ? children : <Navigate to="/" replace />; }
