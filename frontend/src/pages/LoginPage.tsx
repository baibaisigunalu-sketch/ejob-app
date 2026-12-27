import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginWithJson } from '../api';
import type { AuthUser } from '../types';

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin1234');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const user = await loginWithJson(username.trim(), password);
      onLoginSuccess(user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ログインに失敗しました');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-shell">
      <main className="login-card">
        <div className="login-brand">
          <div className="brand-icon" aria-hidden="true">
            EJ
          </div>
          <div>
            <h1 className="brand-title">ejob-app</h1>
            <p className="brand-sub">個人輸出物販 仕入れ台帳システム</p>
          </div>
        </div>

        <h2 className="login-heading">ログイン</h2>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="login-username">ユーザー名またはメールアドレス</label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin または admin@ejob-app.local"
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password">パスワード</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="パスワードを入力"
            />
          </div>

          <button type="submit" className="btn btn-primary login-submit" disabled={submitting}>
            {submitting ? '認証中...' : 'ログイン'}
          </button>
        </form>

        <div className="login-demo-box">
          <p className="login-demo-title">動作確認用アカウント</p>
          <div className="login-demo-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setUsername('admin');
                setPassword('admin1234');
                setError(null);
              }}
            >
              管理者 (admin)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setUsername('demo');
                setPassword('demo1234');
                setError(null);
              }}
            >
              一般 (demo)
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
