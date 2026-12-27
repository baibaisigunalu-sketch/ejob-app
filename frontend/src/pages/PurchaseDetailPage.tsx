import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  adjustPurchaseQuantity,
  deletePurchase,
  fetchPurchaseById,
  togglePurchaseSold,
  updatePurchase,
} from '../api';
import { PurchaseFormDialog } from '../components/PurchaseFormDialog';
import type { AuthUser, Purchase, PurchasePayload } from '../types';

interface PurchaseDetailPageProps {
  user: AuthUser;
  onLogout: () => void;
}

const DEFAULT_USD_RATE = 160.0;

function isHttpUrl(value: string | null): value is string {
  if (!value) return false;
  return /^https?:\/\//i.test(value.trim());
}

function formatJpy(value: number): string {
  return `¥${Math.round(value).toLocaleString('ja-JP')}`;
}

function formatUsd(value: number | null): string {
  if (value === null || value === undefined) return '—';
  return `$${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function toPayload(p: Purchase): PurchasePayload {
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

const EMPTY_FORM: PurchasePayload = {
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

export function PurchaseDetailPage({ user }: PurchaseDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const numericId = id ? Number(id) : Number.NaN;
  const isValidId = Number.isInteger(numericId) && numericId > 0;

  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [loading, setLoading] = useState(isValidId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [form, setForm] = useState<PurchasePayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isValidId) return;
    let active = true;

    const load = async () => {
      try {
        const data = await fetchPurchaseById(numericId);
        if (active) setPurchase(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : '詳細データの取得に失敗しました');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isValidId, numericId]);

  const displayError = !isValidId ? '不正なIDが指定されました' : error;

  const handleToggleSold = async () => {
    if (!purchase) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await togglePurchaseSold(purchase.id, !purchase.sold);
      setPurchase(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ステータス更新に失敗しました');
    } finally {
      setBusy(false);
    }
  };

  const handleAdjustQuantity = async (delta: number) => {
    if (!purchase || (delta < 0 && purchase.quantity <= 0)) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await adjustPurchaseQuantity(purchase.id, delta);
      setPurchase(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : '在庫数の更新に失敗しました');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenEdit = () => {
    if (!purchase) return;
    setForm(toPayload(purchase));
    setFormError(null);
    dialogRef.current?.showModal();
  };

  const handleCloseEdit = () => {
    setFormError(null);
    dialogRef.current?.close();
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchase || !form) return;
    setSaving(true);
    setFormError(null);
    try {
      const updated = await updatePurchase(purchase.id, form);
      setPurchase(updated);
      handleCloseEdit();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '更新に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!purchase) return;
    if (!window.confirm(`「${purchase.itemName}」を削除しますか？`)) return;
    setBusy(true);
    try {
      await deletePurchase(purchase.id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '削除に失敗しました');
      setBusy(false);
    }
  };

  const calcQty = purchase ? Math.max(1, purchase.quantity) : 1;
  const totalCostJpy = purchase ? purchase.purchasePriceJpy * calcQty : 0;
  const expectedSalesJpy =
    purchase && purchase.expectedSalePriceUsd !== null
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
            <Link to="/member" className="user-chip user-chip-link">
              {user.displayName}
            </Link>
          </div>
        </div>
      </header>

      <main className="main-content">
        {displayError && (
          <div className="error-banner" role="alert">
            {displayError}
          </div>
        )}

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
        onChange={setForm}
        onClose={handleCloseEdit}
        onSubmit={handleEditSubmit}
      />
    </div>
  );
}
