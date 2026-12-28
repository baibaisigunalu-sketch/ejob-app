import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../useAuth.js';

/**
 * 認証が必要な画面を保護するルートラッパー
 * 未ログインの場合はログイン画面（/login）へリダイレクトします。
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, authChecking } = useAuth();
  const location = useLocation();

  if (authChecking) {
    return (
      <div className="login-shell">
        <main className="login-card">
          <p className="empty-state">ログイン状態を確認中...</p>
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search,
          notice: 'この画面を表示するにはログインが必要です。',
        }}
      />
    );
  }

  return children;
}
