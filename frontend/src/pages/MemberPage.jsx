import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, fetchCurrentUser, getErrorMessage } from '../api.js';
import { useAuth } from '../useAuth.js';
import { StatusBanner } from '../components/StatusBanner.jsx';

export function MemberPage() {
  const { setAuthenticatedUser, clearAuth, logout } = useAuth();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMember = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const current = await fetchCurrentUser();
      setMember(current);
      setAuthenticatedUser(current);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAuth();
        navigate('/login', {
          replace: true,
          state: { notice: '未ログインまたはセッション切れのため、ログイン画面へ移動しました。' },
        });
        return;
      }
      setError(getErrorMessage(err, '会員情報の取得に失敗しました。'));
    } finally {
      setLoading(false);
    }
  }, [clearAuth, navigate, setAuthenticatedUser]);

  useEffect(() => {
    let active = true;
    const loadMember = async () => {
      try {
        const current = await fetchCurrentUser();
        if (!active) return;
        setMember(current);
        setAuthenticatedUser(current);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          clearAuth();
          navigate('/login', {
            replace: true,
            state: { notice: '未ログインまたはセッション切れのため、ログイン画面へ移動しました。' },
          });
          return;
        }
        setError(getErrorMessage(err, '会員情報の取得に失敗しました。'));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void loadMember();
    return () => {
      active = false;
    };
  }, [clearAuth, navigate, setAuthenticatedUser]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', {
      replace: true,
      state: { notice: 'ログアウトしました。' },
    });
  };

  if (loading) {
    return (
      <div className="login-shell">
        <main className="login-card">
          <p className="empty-state">ログイン状態を確認中...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="login-shell">
      <main className="login-card">
        <div className="login-brand">
          <div className="brand-icon" aria-hidden="true">
            EJ
          </div>
          <div>
            <h1 className="brand-title">ejob-app マイページ</h1>
            <p className="brand-sub">ログイン中の会員情報</p>
          </div>
        </div>

        <StatusBanner
          type="error"
          message={error}
          onRetry={() => void fetchMember()}
          onClose={() => setError(null)}
        />

        {member && (
          <dl className="member-details">
            <div>
              <dt>表示名</dt>
              <dd>{member.displayName}</dd>
            </div>
            <div>
              <dt>ユーザー名</dt>
              <dd className="mono">{member.username}</dd>
            </div>
            <div>
              <dt>メールアドレス</dt>
              <dd className="mono">{member.email}</dd>
            </div>
            <div>
              <dt>ロール</dt>
              <dd>
                <span className="kpi-pill blue">{member.role}</span>
              </dd>
            </div>
          </dl>
        )}

        <div className="member-actions">
          <Link to="/" className="btn btn-primary">
            仕入れ台帳へ戻る
          </Link>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            ログアウト
          </button>
        </div>
      </main>
    </div>
  );
}
