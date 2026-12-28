import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage, loginWithJson } from '../api.js';
import { StatusBanner } from '../components/StatusBanner.jsx';
import { useAuth } from '../useAuth.js';
import { validateLoginForm } from '../validation.js';

export function LoginPage() {
  const { isAuthenticated, authChecking, setAuthenticatedUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const formRef = useRef(null);
  const [redirectTarget] = useState(() =>
    location.state?.from && location.state.from !== '/login' ? location.state.from : '/',
  );

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin1234');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState(() => location.state?.notice ?? null);

  useEffect(() => {
    if (location.state?.notice || location.state?.from) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  if (!authChecking && isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateLoginForm(username, password);
    if (!validation.isValid) {
      setFieldErrors(validation.fieldErrors);
      setError(validation.summaryMessage);
      window.requestAnimationFrame(() => {
        formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
      });
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    setNotice(null);
    try {
      const user = await loginWithJson(username.trim(), password);
      setAuthenticatedUser(user);
      navigate(redirectTarget, {
        replace: true,
        state: { notice: `${user.displayName} さんとしてログインしました。` },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'ログインに失敗しました。'));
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

        <StatusBanner
          type="info"
          message={notice}
          onClose={() => setNotice(null)}
        />

        <StatusBanner
          type="error"
          message={error}
          onClose={() => setError(null)}
        />

        <form ref={formRef} className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-username">ユーザー名またはメールアドレス</label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              required
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby={fieldErrors.username ? 'login-username-error' : undefined}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (fieldErrors.username) {
                  setFieldErrors((prev) => ({ ...prev, username: '' }));
                }
              }}
              placeholder="admin または admin@ejob-app.local"
            />
            {fieldErrors.username && (
              <p id="login-username-error" className="field-error">
                <span aria-hidden="true">! </span>
                {fieldErrors.username}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">パスワード</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
              placeholder="パスワードを入力"
            />
            {fieldErrors.password && (
              <p id="login-password-error" className="field-error">
                <span aria-hidden="true">! </span>
                {fieldErrors.password}
              </p>
            )}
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
                setFieldErrors({});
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
                setFieldErrors({});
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
