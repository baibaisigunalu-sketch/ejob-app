import { useCallback, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LedgerPage } from './pages/LedgerPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MemberPage } from './pages/MemberPage.jsx';
import { PurchaseDetailPage } from './pages/PurchaseDetailPage.jsx';
import './App.css';

const AUTH_STORAGE_KEY = 'ejob_auth_user';

function loadStoredUser() {
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(() => loadStoredUser());

  const handleLoginSuccess = useCallback((loggedInUser) => {
    setUser(loggedInUser);
    try {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(loggedInUser));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleLogout = useCallback(() => {
    setUser(null);
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  return (
    <Routes>
      <Route
        path="/login"
        element={<LoginPage onLoginSuccess={handleLoginSuccess} />}
      />
      <Route
        path="/member"
        element={<MemberPage onUserSynced={handleLoginSuccess} onLogout={handleLogout} />}
      />
      <Route
        path="/purchases/:id"
        element={
          user ? (
            <PurchaseDetailPage user={user} onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/"
        element={
          user ? (
            <LedgerPage user={user} onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
    </Routes>
  );
}
