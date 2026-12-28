import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ApiError,
  adjustPurchaseQuantity,
  deletePurchase,
  fetchPurchaseById,
  getErrorMessage,
  togglePurchaseSold,
  updatePurchase,
} from '../api.js';
import { useAuth } from '../useAuth.js';
import { PurchaseFormDialog } from '../components/PurchaseFormDialog.jsx';
import { StatusBanner } from '../components/StatusBanner.jsx';
import { validatePurchaseForm } from '../validation.js';

const DEFAULT_USD_RATE = 160.0;

function isHttpUrl(value) {
  if (!value) return false;
  return /^https?:\/\//i.test(value.trim());
}

function formatJpy(value) {
  return `¥${Math.round(value).toLocaleString('ja-JP')}`;
}

function formatUsd(value) {
  if (value === null || value === undefined) return '—';
  return `$${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function toPayload(p) {
  return {
    purchaseDate: p.purchaseDate,
    supplier: p.supplier ?? '',
    brand: p.brand ?? '',
    itemName: p.itemName,
    quantity: p.quantity,
    purchasePriceJpy: p.purchasePriceJpy,
    expectedSalePriceUsd: p.expectedSalePriceUsd,
    asin: p.asin ?? '',
    sku: p.sku ?? '',
    productUrlUs: p.productUrlUs ?? '',
    productUrlJp: p.productUrlJp ?? '',
    kitamuraOther: p.kitamuraOther ?? '',
    memo: p.memo ?? '',
    sold: p.sold,
  };
}

const EMPTY_FORM = {
  purchaseDate: '',
  supplier: '',
  brand: '',
  itemName: '',
  quantity: 1,
  purchasePriceJpy: 0,
  expectedSalePriceUsd: null,
  asin: '',
  sku: '',
  productUrlUs: '',
  productUrlJp: '',
  kitamuraOther: '',
  memo: '',
  sold: false,
};

export function PurchaseDetailPage() {
  const { user, clearAuth, logout } = useAuth();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const numericId = id ? Number(id) : Number.NaN;
  const isValidId = Number.isInteger(numericId) && numericId > 0;

  const [purchase, setPurchase] = useState(null);
  const [loading, setLoading] = useState(isValidId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const dialogRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleUnauthorized = useCallback(() => {
    clearAuth();
    navigate('/login', {
      replace: true,
      state: {
        from: location.pathname + location.search,
        notice: 'セッションが切れました。再度ログインしてください。',
      },
    });
  }, [clearAuth, location.pathname, location.search, navigate]);

  const loadDetail = useCallback(async () => {
    if (!isValidId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPurchaseById(numericId);
      setPurchase(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized();
        return;
      }
      setError(getErrorMessage(err, '詳細データの取得に失敗しました。'));
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized, isValidId, numericId]);

  useEffect(() => {
    if (!isValidId) return;
    let active = true;

    const load = async () => {
      try {
        const data = await fetchPurchaseById(numericId);
        if (active) setPurchase(data);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized();
          return;
        }
        setError(getErrorMessage(err, '詳細データの取得に失敗しました。'));
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [handleUnauthorized, isValidId, numericId]);

  const displayError = !isValidId ? '不正なIDが指定されました。URLを確認してください。' : error;

  const handleToggleSold = async () => {
    if (!purchase) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await togglePurchaseSold(purchase.id, !purchase.sold);
      setPurchase(updated);
      setNotice(
        `「${updated.itemName}」を${updated.sold ? '販売済（暗転）' : '未販売'}に変更しました。`,
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized();
        return;
      }
      setNotice(null);
      setError(getErrorMessage(err, 'ステータス更新に失敗しました。'));
    } finally {
      setBusy(false);
    }
  };

  const handleAdjustQuantity = async (delta) => {
    if (!purchase || (delta < 0 && purchase.quantity <= 0)) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await adjustPurchaseQuantity(purchase.id, delta);
      setPurchase(updated);
      const soldSuffix = updated.quantity === 0 && updated.sold ? '（在庫0のため販売済に更新）' : '';
      setNotice(`在庫数を ${updated.quantity} に更新しました。${soldSuffix}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized();
        return;
      }
      setNotice(null);
      setError(getErrorMessage(err, '在庫数の更新に失敗しました。'));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenEdit = () => {
    if (!purchase) return;
    setForm(toPayload(purchase));
    setFormError(null);
    setFieldErrors({});
    dialogRef.current?.showModal();
  };

  const handleCloseEdit = () => {
    setFormError(null);
    setFieldErrors({});
    dialogRef.current?.close();
  };

  const handleClearFieldError = (fieldName) => {
    setFieldErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!purchase) return false;

    const validation = validatePurchaseForm(form);
    if (!validation.isValid) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.summaryMessage);
      return false;
    }

    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const payload = {
        ...form,
        itemName: form.itemName.trim(),
        supplier: form.supplier.trim(),
        brand: form.brand.trim(),
        asin: form.asin.trim(),
        sku: form.sku.trim(),
        productUrlUs: form.productUrlUs.trim(),
        productUrlJp: form.productUrlJp.trim(),
        kitamuraOther: form.kitamuraOther.trim(),
        memo: form.memo.trim(),
        quantity: Number(form.quantity),
        purchasePriceJpy: Number(form.purchasePriceJpy),
      };
      const updated = await updatePurchase(purchase.id, payload);
      setPurchase(updated);
      handleCloseEdit();
      setNotice(`「${updated.itemName}」を更新しました。`);
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleCloseEdit();
        handleUnauthorized();
        return false;
      }
      if (err instanceof ApiError && err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(getErrorMessage(err, '更新処理に失敗しました。'));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!purchase) return;
    if (!window.confirm(`「${purchase.itemName}」を削除しますか？`)) return;
    setBusy(true);
    setError(null);
    try {
      await deletePurchase(purchase.id);
      navigate('/', {
        replace: true,
        state: { notice: `「${purchase.itemName}」を削除しました。` },
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized();
        return;
      }
      setNotice(null);
      setError(getErrorMessage(err, '削除処理に失敗しました。'));
      setBusy(false);
    }
  };

  const handleLogoutClick = async () => {
    await logout();
    navigate('/login', {
      replace: true,
      state: { notice: 'ログアウトしました。' },
    });
  };

  const calcQty = purchase ? Math.max(1, purchase.quantity) : 1;
  const totalCostJpy = purchase ? purchase.purchasePriceJpy * calcQty : 0;
  const expectedSalesJpy =
    purchase && purchase.expectedSalePriceUsd !== null && purchase.expectedSalePriceUsd !== undefined
      ? Number(purchase.expectedSalePriceUsd) * calcQty * DEFAULT_USD_RATE
      : null;
  const estimatedProfitJpy =
    expectedSalesJpy !== null ? expectedSalesJpy - totalCostJpy : null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand brand-link">
            <div className="brand-icon" aria-hidden="true">
              EJ
            </div>
            <div>
              <h1 className="brand-title">ejob-app</h1>
              <p className="brand-sub">仕入れ詳細</p>
            </div>
          </Link>

          <div className="topbar-actions">
            <Link to="/" className="btn btn-secondary">
              ← 一覧へ戻る
            </Link>
            <div className="user-chip">
              <Link to="/member" className="user-chip-link">
                {user?.displayName}
              </Link>
              <button type="button" className="icon-action" onClick={handleLogoutClick}>
                ログアウト
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="main-content">
        <StatusBanner
          type="success"
          message={notice}
          onClose={() => setNotice(null)}
        />

        <StatusBanner
          type="error"
          message={displayError}
          onRetry={isValidId ? () => void loadDetail() : undefined}
          onClose={isValidId ? () => setError(null) : undefined}
        />

        {loading ? (
          <section className="detail-card">
            <p className="empty-state">詳細データを読み込み中...</p>
          </section>
        ) : !purchase ? (
          <section className="detail-card">
            <p className="empty-state">該当する仕入れデータが見つかりませんでした。</p>
            <div className="detail-footer">
              <Link to="/" className="btn btn-primary">
                仕入れ台帳一覧へ戻る
              </Link>
            </div>
          </section>
        ) : (
          <section className={`detail-card ${purchase.sold ? 'is-sold' : ''}`}>
            <div className="detail-header">
              <div>
                <p className="detail-meta mono">
                  ID #{purchase.id} ・ 仕入日 {purchase.purchaseDate}
                  {purchase.ownerName ? ` ・ 登録者 ${purchase.ownerName}` : ''}
                </p>
                <h2 className="detail-title">{purchase.itemName}</h2>
              </div>
              <div className="detail-header-actions">
                <button
                  type="button"
                  className={`sold-toggle ${purchase.sold ? 'sold' : ''}`}
                  disabled={busy}
                  onClick={handleToggleSold}
                  aria-pressed={purchase.sold}
                >
                  {purchase.sold ? '✓ 販売済（暗転）' : '未販売'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={busy}
                  onClick={handleOpenEdit}
                >
                  編集
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={busy}
                  onClick={handleDelete}
                >
                  削除
                </button>
              </div>
            </div>

            <dl className="detail-grid">
              <div>
                <dt>日付</dt>
                <dd className="mono">{purchase.purchaseDate}</dd>
              </div>
              <div>
                <dt>仕入先</dt>
                <dd>{purchase.supplier || '—'}</dd>
              </div>
              <div>
                <dt>ブランド</dt>
                <dd>{purchase.brand || '—'}</dd>
              </div>
              <div>
                <dt>個数（在庫増減）</dt>
                <dd>
                  <div className="qty-stepper">
                    <button
                      type="button"
                      className="qty-btn"
                      disabled={busy || purchase.quantity <= 0}
                      onClick={() => handleAdjustQuantity(-1)}
                      aria-label="在庫を1減らす"
                    >
                      −
                    </button>
                    <span className={`qty-value ${purchase.quantity > 1 ? 'multi' : ''}`}>
                      {purchase.quantity}
                    </span>
                    <button
                      type="button"
                      className="qty-btn"
                      disabled={busy}
                      onClick={() => handleAdjustQuantity(1)}
                      aria-label="在庫を1増やす"
                    >
                      +
                    </button>
                  </div>
                </dd>
              </div>
              <div>
                <dt>仕入価格（単価）</dt>
                <dd className="mono">{formatJpy(purchase.purchasePriceJpy)}</dd>
              </div>
              <div>
                <dt>販売予定価格（ドル）</dt>
                <dd className="mono">{formatUsd(purchase.expectedSalePriceUsd)}</dd>
              </div>
              <div>
                <dt>仕入合計（円）</dt>
                <dd className="mono">{formatJpy(totalCostJpy)}</dd>
              </div>
              <div>
                <dt>見込粗利（¥{DEFAULT_USD_RATE.toFixed(1)} 換算）</dt>
                <dd className="mono">
                  {estimatedProfitJpy !== null ? formatJpy(estimatedProfitJpy) : '—'}
                </dd>
              </div>
              <div>
                <dt>ASIN</dt>
                <dd className="mono">{purchase.asin || '—'}</dd>
              </div>
              <div>
                <dt>SKU</dt>
                <dd className="mono">{purchase.sku || '—'}</dd>
              </div>
              <div>
                <dt>商品ページ（アメリカ）</dt>
                <dd>
                  {isHttpUrl(purchase.productUrlUs) ? (
                    <a
                      className="link-badge"
                      href={purchase.productUrlUs}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ↗ {purchase.productUrlUs}
                    </a>
                  ) : (
                    purchase.productUrlUs || '—'
                  )}
                </dd>
              </div>
              <div>
                <dt>商品ページ（日本）</dt>
                <dd>
                  {isHttpUrl(purchase.productUrlJp) ? (
                    <a
                      className="link-badge"
                      href={purchase.productUrlJp}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ↗ {purchase.productUrlJp}
                    </a>
                  ) : (
                    purchase.productUrlJp || '—'
                  )}
                </dd>
              </div>
              <div>
                <dt>キタムラ他</dt>
                <dd>
                  {isHttpUrl(purchase.kitamuraOther) ? (
                    <a
                      className="link-badge"
                      href={purchase.kitamuraOther}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ↗ {purchase.kitamuraOther}
                    </a>
                  ) : (
                    purchase.kitamuraOther || '—'
                  )}
                </dd>
              </div>
              <div className="detail-full">
                <dt>メモ</dt>
                <dd>{purchase.memo || '—'}</dd>
              </div>
            </dl>
          </section>
        )}
      </main>

      <PurchaseFormDialog
        dialogRef={dialogRef}
        editingId={purchase?.id ?? null}
        form={form}
        saving={saving}
        formError={formError}
        fieldErrors={fieldErrors}
        onChange={setForm}
        onClearFieldError={handleClearFieldError}
        onClose={handleCloseEdit}
        onSubmit={handleEditSubmit}
      />
    </div>
  );
}
