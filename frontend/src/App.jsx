import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { LedgerPage } from './pages/LedgerPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MemberPage } from './pages/MemberPage.jsx';
import { PurchaseDetailPage } from './pages/PurchaseDetailPage.jsx';
import './App.css';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/member"
          element={
            <ProtectedRoute>
              <MemberPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/purchases/:id"
          element={
            <ProtectedRoute>
              <PurchaseDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <LedgerPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
