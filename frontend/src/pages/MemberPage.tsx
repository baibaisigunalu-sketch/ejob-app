import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, fetchCurrentUser, logoutApi } from '../api';
import type { AuthUser } from '../types';

interface MemberPageProps {
  onUserSynced: (user: AuthUser) => void;
  onLogout: () => void;
}

export function MemberPage({ onUserSynced, onLogout }: MemberPageProps) {
  const navigate = useNavigate();
  const [member, setMember] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadMember = async () => {
      try {
        const current = await fetchCurrentUser();
        if (!active) return;
        setMember(current);
        onUserSynced(current);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          onLogout();
          navigate('/login', { replace: true });
          return;
        }
        setError(err instanceof Error ? err.message : '会員情報の取得に失敗しました');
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
  }, [navigate, onLogout, onUserSynced]);

  const handleLogout = async () => {
    try {
      await logoutApi();
    } finally {
      onLogout();
      navigate('/login', { replace: true });
    }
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

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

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
