import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { logoutApi } from '../api';
import type { AuthUser } from '../types';

interface HeaderBarProps {
  user: AuthUser;
  searchText: string;
  usdRate: number;
  onSearchChange: (value: string) => void;
  onUsdRateChange: (value: number) => void;
  onExportCsv: () => void;
  onOpenCreate: () => void;
  onLogout: () => void;
}

const MIN_RATE = 50;
const MAX_RATE = 500;
const RATE_STEP = 0.5;

export function HeaderBar({
  user,
  searchText,
  usdRate,
  onSearchChange,
  onUsdRateChange,
  onExportCsv,
  onOpenCreate,
  onLogout,
}: HeaderBarProps) {
  const navigate = useNavigate();
  const [rateText, setRateText] = useState<string>(() => usdRate.toFixed(1));

  const adjustRate = (delta: number) => {
    const next = Math.min(
      MAX_RATE,
      Math.max(MIN_RATE, Math.round((usdRate + delta) * 10) / 10),
    );
    onUsdRateChange(next);
    setRateText(next.toFixed(1));
  };

  const handleRateInput = (raw: string) => {
    setRateText(raw);
    const parsed = Number.parseFloat(raw);
    if (!Number.isNaN(parsed) && parsed >= MIN_RATE && parsed <= MAX_RATE) {
      onUsdRateChange(Math.round(parsed * 10) / 10);
    }
  };

  const handleRateBlur = () => {
    setRateText(usdRate.toFixed(1));
  };

  const handleLogoutClick = async () => {
    try {
      await logoutApi();
    } finally {
      onLogout();
      navigate('/login', { replace: true });
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand brand-link">
          <div className="brand-icon" aria-hidden="true">
            EJ
          </div>
          <div>
            <h1 className="brand-title">ejob-app</h1>
            <p className="brand-sub">個人輸出物販 仕入れ台帳</p>
          </div>
        </Link>

        <div className="search-box">
          <span className="search-icon" aria-hidden="true">
            🔍
          </span>
          <input
            type="search"
            value={searchText}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="商品名、ブランド、SKU、ASIN、仕入先で検索..."
            aria-label="仕入れ台帳を検索"
          />
        </div>

        <div className="topbar-actions">
          <div className="rate-control" role="group" aria-label="想定為替レート">
            <label htmlFor="fx-rate-input">想定為替 $1 = ¥</label>
            <input
              id="fx-rate-input"
              type="number"
              min={MIN_RATE}
              max={MAX_RATE}
              step={0.1}
              value={rateText}
              onChange={(e) => handleRateInput(e.target.value)}
              onBlur={handleRateBlur}
            />
            <button
              type="button"
              className="qty-btn"
              onClick={() => adjustRate(-RATE_STEP)}
              aria-label="想定為替を0.5円下げる"
              title="−0.5円"
            >
              −
            </button>
            <button
              type="button"
              className="qty-btn"
              onClick={() => adjustRate(RATE_STEP)}
              aria-label="想定為替を0.5円上げる"
              title="+0.5円"
            >
              +
            </button>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onExportCsv}>
            CSVエクスポート
          </button>
          <button type="button" className="btn btn-primary" onClick={onOpenCreate}>
            + 新規仕入れ登録
          </button>
          <div className="user-chip">
            <Link to="/member" className="user-chip-link">
              {user.displayName}
            </Link>
            <button type="button" className="icon-action" onClick={handleLogoutClick}>
              ログアウト
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
