/**
 * 通信結果（成功・エラー・案内）を表示する共通バナーコンポーネント
 */
export function StatusBanner({
  type = 'info',
  message,
  onClose,
  onRetry,
  retryLabel = '再読み込み',
}) {
  if (!message) return null;

  const isError = type === 'error';
  const icon = type === 'success' ? '✓' : isError ? '!' : 'i';

  return (
    <div
      className={`status-banner status-banner-${type}`}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
    >
      <div className="status-banner-content">
        <span className="status-banner-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="status-banner-text">{message}</span>
      </div>

      <div className="status-banner-actions">
        {onRetry && (
          <button type="button" className="btn btn-secondary status-banner-btn" onClick={onRetry}>
            {retryLabel}
          </button>
        )}
        {onClose && (
          <button
            type="button"
            className="status-banner-close"
            onClick={onClose}
            aria-label="メッセージを閉じる"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
