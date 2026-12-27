import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  adjustPurchaseQuantity,
  createPurchase,
  deletePurchase,
  fetchPurchases,
  togglePurchaseSold,
  updatePurchase,
} from './api';
import type { PeriodMode, Purchase, PurchasePayload, SoldFilter } from './types';
import './App.css';

const INITIAL_NOW = new Date();
const TODAY = INITIAL_NOW.toISOString().slice(0, 10);
const INITIAL_YEAR = INITIAL_NOW.getFullYear();
const INITIAL_MONTH = INITIAL_NOW.getMonth() + 1;
const INITIAL_DAY = INITIAL_NOW.getDate();

function emptyForm(defaultDate: string): PurchasePayload {
  return {
    purchaseDate: defaultDate,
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
}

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

export default function App() {
  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const [selectedYear, setSelectedYear] = useState<number>(INITIAL_YEAR);
  const [selectedMonth, setSelectedMonth] = useState<number>(INITIAL_MONTH);
  const [soldFilter, setSoldFilter] = useState<SoldFilter>('all');
  const [searchText, setSearchText] = useState<string>('');
  const [usdRate, setUsdRate] = useState<number>(150);

  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());

  // Dialog state
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PurchasePayload>(() => emptyForm(TODAY));
  const [saving, setSaving] = useState<boolean>(false);

  const loadPurchases = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: { year?: number; month?: number; q?: string } = {};
      if (periodMode === 'month') {
        params.year = selectedYear;
        params.month = selectedMonth;
      } else if (periodMode === 'year') {
        params.year = selectedYear;
      }
      if (searchText.trim()) {
        params.q = searchText.trim();
      }
      const data = await fetchPurchases(params);
      setPurchases(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'データの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  }, [periodMode, selectedYear, selectedMonth, searchText]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPurchases();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadPurchases]);

  const filteredPurchases = useMemo(() => {
    if (soldFilter === 'active') return purchases.filter((p) => !p.sold);
    if (soldFilter === 'sold') return purchases.filter((p) => p.sold);
    return purchases;
  }, [purchases, soldFilter]);

  const kpi = useMemo(() => {
    let totalItems = 0;
    let totalQty = 0;
    let activeQty = 0;
    let soldCount = 0;
    let totalCostJpy = 0;
    let totalExpectedUsd = 0;

    for (const p of purchases) {
      totalItems += 1;
      const qty = Math.max(0, p.quantity);
      const calcQty = qty > 0 ? qty : 1;
      totalQty += qty;
      if (p.sold) {
        soldCount += 1;
      } else {
        activeQty += qty;
      }
      totalCostJpy += p.purchasePriceJpy * calcQty;
      if (p.expectedSalePriceUsd !== null) {
        totalExpectedUsd += Number(p.expectedSalePriceUsd) * calcQty;
      }
    }

    const expectedSalesJpy = totalExpectedUsd * usdRate;
    const estimatedProfitJpy = expectedSalesJpy - totalCostJpy;
    const profitMargin =
      expectedSalesJpy > 0 ? (estimatedProfitJpy / expectedSalesJpy) * 100 : 0;

    return {
      totalItems,
      totalQty,
      activeQty,
      soldCount,
      activeCount: totalItems - soldCount,
      totalCostJpy,
      totalExpectedUsd,
      estimatedProfitJpy,
      profitMargin,
    };
  }, [purchases, usdRate]);

  const yearOptions = useMemo(() => {
    const list: number[] = [];
    for (let y = INITIAL_YEAR + 1; y >= INITIAL_YEAR - 5; y -= 1) {
      list.push(y);
    }
    return list;
  }, []);

  const shiftPeriod = (direction: -1 | 1) => {
    if (periodMode === 'year') {
      setSelectedYear((y) => y + direction);
      return;
    }
    if (periodMode === 'month') {
      const nextMonth = selectedMonth + direction;
      if (nextMonth < 1) {
        setSelectedYear((y) => y - 1);
        setSelectedMonth(12);
      } else if (nextMonth > 12) {
        setSelectedYear((y) => y + 1);
        setSelectedMonth(1);
      } else {
        setSelectedMonth(nextMonth);
      }
    }
  };

  const withBusy = async (id: number, fn: () => Promise<void>) => {
    setBusyIds((prev) => new Set(prev).add(id));
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : '更新に失敗しました');
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleToggleSold = (purchase: Purchase) => {
    void withBusy(purchase.id, async () => {
      const updated = await togglePurchaseSold(purchase.id, !purchase.sold);
      setPurchases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    });
  };

  const handleAdjustQuantity = (purchase: Purchase, delta: number) => {
    if (delta < 0 && purchase.quantity <= 0) return;
    void withBusy(purchase.id, async () => {
      const updated = await adjustPurchaseQuantity(purchase.id, delta);
      setPurchases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    });
  };

  const handleDelete = (purchase: Purchase) => {
    if (!window.confirm(`「${purchase.itemName}」を削除しますか？`)) return;
    void withBusy(purchase.id, async () => {
      await deletePurchase(purchase.id);
      setPurchases((prev) => prev.filter((p) => p.id !== purchase.id));
    });
  };

  const openCreateDialog = () => {
    const defaultDate =
      periodMode === 'month'
        ? `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(
            Math.min(INITIAL_DAY, 28),
          ).padStart(2, '0')}`
        : TODAY;
    setEditingId(null);
    setForm(emptyForm(defaultDate));
    dialogRef.current?.showModal();
  };

  const openEditDialog = (purchase: Purchase) => {
    setEditingId(purchase.id);
    setForm({
      purchaseDate: purchase.purchaseDate,
      supplier: purchase.supplier ?? '',
      brand: purchase.brand ?? '',
      itemName: purchase.itemName,
      quantity: purchase.quantity,
      purchasePriceJpy: purchase.purchasePriceJpy,
      expectedSalePriceUsd: purchase.expectedSalePriceUsd,
      asin: purchase.asin ?? '',
      sku: purchase.sku ?? '',
      productUrlUs: purchase.productUrlUs ?? '',
      productUrlJp: purchase.productUrlJp ?? '',
      kitamuraOther: purchase.kitamuraOther ?? '',
      memo: purchase.memo ?? '',
      sold: purchase.sold,
    });
    dialogRef.current?.showModal();
  };

  const closeDialog = () => {
    dialogRef.current?.close();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingId === null) {
        await createPurchase(form);
      } else {
        await updatePurchase(editingId, form);
      }
      closeDialog();
      await loadPurchases();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      '状態',
      '日付',
      '仕入先',
      'ブランド',
      '商品名',
      '個数',
      '仕入価格',
      '販売予定価格(ドル)',
      'ASIN',
      'SKU',
      '商品ページ（アメリカ）',
      '商品ページ（日本）',
      'キタムラ他',
      'メモ',
    ];
    const escape = (val: unknown) => {
      const str = val === null || val === undefined ? '' : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const rows = filteredPurchases.map((p) =>
      [
        p.sold ? '販売済' : '未販売',
        p.purchaseDate,
        p.supplier ?? '',
        p.brand ?? '',
        p.itemName,
        p.quantity,
        p.purchasePriceJpy,
        p.expectedSalePriceUsd ?? '',
        p.asin ?? '',
        p.sku ?? '',
        p.productUrlUs ?? '',
        p.productUrlJp ?? '',
        p.kitamuraOther ?? '',
        p.memo ?? '',
      ]
        .map(escape)
        .join(','),
    );
    const csv = `\uFEFF${headers.map(escape).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const suffix =
      periodMode === 'month'
        ? `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`
        : periodMode === 'year'
          ? `${selectedYear}`
          : 'all';
    link.href = url;
    link.download = `ejob-purchases-${suffix}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const periodHeading =
    periodMode === 'month'
      ? `${selectedYear}年${selectedMonth}月`
      : periodMode === 'year'
        ? `${selectedYear}年（年間）`
        : '全期間';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              EJ
            </div>
            <div>
              <h1 className="brand-title">ejob-app</h1>
              <p className="brand-sub">個人輸出物販 仕入れ台帳</p>
            </div>
          </div>

          <div className="search-box">
            <span className="search-icon" aria-hidden="true">
              🔍
            </span>
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="商品名、ブランド、SKU、ASIN、仕入先で検索..."
              aria-label="仕入れ台帳を検索"
            />
          </div>

          <div className="topbar-actions">
            <label className="rate-control">
              <span>想定為替</span>
              <span>$1 = ¥</span>
              <input
                type="number"
                min={50}
                max={500}
                step={1}
                value={usdRate}
                onChange={(e) => setUsdRate(Number(e.target.value) || 150)}
              />
            </label>
            <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
              CSVエクスポート
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreateDialog}>
              + 新規仕入れ登録
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {/* 月別・年間別・全期間 切替バー */}
        <section className="period-bar" aria-label="表示期間の切り替え">
          <div className="period-left">
            <div className="segmented" role="group" aria-label="集計単位">
              <button
                type="button"
                className={periodMode === 'month' ? 'active' : ''}
                onClick={() => setPeriodMode('month')}
              >
                月別
              </button>
              <button
                type="button"
                className={periodMode === 'year' ? 'active' : ''}
                onClick={() => setPeriodMode('year')}
              >
                年間別
              </button>
              <button
                type="button"
                className={periodMode === 'all' ? 'active' : ''}
                onClick={() => setPeriodMode('all')}
              >
                すべて
              </button>
            </div>

            {periodMode !== 'all' && (
              <div className="period-nav">
                <button
                  type="button"
                  className="nav-arrow"
                  onClick={() => shiftPeriod(-1)}
                  aria-label={periodMode === 'month' ? '前の月' : '前の年'}
                >
                  ‹
                </button>
                <select
                  className="period-select"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  aria-label="年を選択"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}年
                    </option>
                  ))}
                </select>
                {periodMode === 'month' && (
                  <select
                    className="period-select"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    aria-label="月を選択"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        {m}月
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  className="nav-arrow"
                  onClick={() => shiftPeriod(1)}
                  aria-label={periodMode === 'month' ? '次の月' : '次の年'}
                >
                  ›
                </button>
              </div>
            )}
          </div>

          <span className="period-label">
            表示期間: <strong>{periodHeading}</strong>（{purchases.length}件）
          </span>
        </section>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        {/* KPI サマリー */}
        <section className="kpi-grid" aria-label="集計サマリー">
          <div className="kpi-card">
            <span className="kpi-label">{periodHeading} の在庫・件数</span>
            <span className="kpi-value">{kpi.totalQty} 点</span>
            <div className="kpi-sub">
              <span className="kpi-pill blue">未販売在庫 {kpi.activeQty}点</span>
              <span className="kpi-pill slate">販売済 {kpi.soldCount}件</span>
            </div>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">仕入総額 (JPY)</span>
            <span className="kpi-value">{formatJpy(kpi.totalCostJpy)}</span>
            <div className="kpi-sub">
              <span>登録レコード {kpi.totalItems}件</span>
            </div>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">販売予定総額 (USD)</span>
            <span className="kpi-value">{formatUsd(kpi.totalExpectedUsd)}</span>
            <div className="kpi-sub">
              <span>円換算 {formatJpy(kpi.totalExpectedUsd * usdRate)}</span>
            </div>
          </div>

          <div className="kpi-card">
            <span className="kpi-label">見込粗利（為替 ¥{usdRate} 換算）</span>
            <span className="kpi-value">{formatJpy(kpi.estimatedProfitJpy)}</span>
            <div className="kpi-sub">
              <span className="kpi-pill green">
                見込粗利率 {kpi.profitMargin.toFixed(1)}%
              </span>
            </div>
          </div>
        </section>

        {/* 台帳テーブル */}
        <section className="table-card">
          <div className="table-toolbar">
            <div className="filter-tabs" role="tablist" aria-label="販売ステータス絞り込み">
              <button
                type="button"
                role="tab"
                aria-selected={soldFilter === 'all'}
                className={`filter-tab ${soldFilter === 'all' ? 'active' : ''}`}
                onClick={() => setSoldFilter('all')}
              >
                すべて ({purchases.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={soldFilter === 'active'}
                className={`filter-tab ${soldFilter === 'active' ? 'active' : ''}`}
                onClick={() => setSoldFilter('active')}
              >
                未販売 ({kpi.activeCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={soldFilter === 'sold'}
                className={`filter-tab ${soldFilter === 'sold' ? 'active' : ''}`}
                onClick={() => setSoldFilter('sold')}
              >
                販売済 ({kpi.soldCount})
              </button>
            </div>
            <span className="table-hint">
              💡 左の「販売済」ボタン1クリックで行を暗転 / 個数の「−」「+」で在庫を即時増減
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="ledger-table-caption"
            className="table-wrapper"
          >
            <table className="ledger-table">
              <caption id="ledger-table-caption" className="sr-only">
                {periodHeading} の仕入れ台帳一覧
              </caption>
              <thead>
                <tr>
                  <th>販売済</th>
                  <th>日付</th>
                  <th>仕入先</th>
                  <th>ブランド</th>
                  <th>商品名</th>
                  <th>個数</th>
                  <th>仕入価格</th>
                  <th>販売予定($)</th>
                  <th>ASIN</th>
                  <th>SKU</th>
                  <th>商品ページ(US)</th>
                  <th>商品ページ(JP)</th>
                  <th>キタムラ他</th>
                  <th>メモ</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={15} className="empty-state">
                      読み込み中...
                    </td>
                  </tr>
                ) : filteredPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="empty-state">
                      {periodHeading} に該当する仕入れデータがありません。「+ 新規仕入れ登録」から追加できます。
                    </td>
                  </tr>
                ) : (
                  filteredPurchases.map((p) => {
                    const isBusy = busyIds.has(p.id);
                    return (
                      <tr key={p.id} className={p.sold ? 'is-sold' : ''}>
                        <td>
                          <button
                            type="button"
                            className={`sold-toggle ${p.sold ? 'sold' : ''}`}
                            disabled={isBusy}
                            onClick={() => handleToggleSold(p)}
                            aria-pressed={p.sold}
                            title={
                              p.sold
                                ? 'クリックして未販売に戻す'
                                : 'クリックして販売済（暗転）にする'
                            }
                          >
                            {p.sold ? '✓ 販売済' : '未販売'}
                          </button>
                        </td>
                        <td className="mono">{p.purchaseDate}</td>
                        <td>{p.supplier || <span className="text-muted">—</span>}</td>
                        <td>{p.brand || <span className="text-muted">—</span>}</td>
                        <td className="item-cell">
                          <span className="item-name-text">{p.itemName}</span>
                        </td>
                        <td>
                          <div className="qty-stepper" aria-label={`${p.itemName} の在庫数`}>
                            <button
                              type="button"
                              className="qty-btn"
                              disabled={isBusy || p.quantity <= 0}
                              onClick={() => handleAdjustQuantity(p, -1)}
                              aria-label="在庫を1減らす"
                              title="在庫を1減らす"
                            >
                              −
                            </button>
                            <span
                              className={`qty-value ${p.quantity > 1 ? 'multi' : ''}`}
                              title={p.quantity > 1 ? '複数在庫あり' : undefined}
                            >
                              {p.quantity}
                            </span>
                            <button
                              type="button"
                              className="qty-btn"
                              disabled={isBusy}
                              onClick={() => handleAdjustQuantity(p, 1)}
                              aria-label="在庫を1増やす"
                              title="在庫を1増やす"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="num">{formatJpy(p.purchasePriceJpy)}</td>
                        <td className="num">{formatUsd(p.expectedSalePriceUsd)}</td>
                        <td className="mono">{p.asin || <span className="text-muted">—</span>}</td>
                        <td className="mono">{p.sku || <span className="text-muted">—</span>}</td>
                        <td>
                          {isHttpUrl(p.productUrlUs) ? (
                            <a
                              className="link-badge"
                              href={p.productUrlUs}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              ↗ US
                            </a>
                          ) : p.productUrlUs ? (
                            p.productUrlUs
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td>
                          {isHttpUrl(p.productUrlJp) ? (
                            <a
                              className="link-badge"
                              href={p.productUrlJp}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              ↗ JP
                            </a>
                          ) : p.productUrlJp ? (
                            p.productUrlJp
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td>
                          {isHttpUrl(p.kitamuraOther) ? (
                            <a
                              className="link-badge"
                              href={p.kitamuraOther}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              ↗ キタムラ他
                            </a>
                          ) : p.kitamuraOther ? (
                            p.kitamuraOther
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="memo-cell" title={p.memo ?? undefined}>
                          {p.memo || <span className="text-muted">—</span>}
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-action"
                              onClick={() => openEditDialog(p)}
                            >
                              編集
                            </button>
                            <button
                              type="button"
                              className="icon-action delete"
                              disabled={isBusy}
                              onClick={() => handleDelete(p)}
                            >
                              削除
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* 新規登録 / 編集モーダル (native <dialog>) */}
      <dialog
        ref={dialogRef}
        className="purchase-dialog"
        aria-labelledby="purchase-dialog-title"
      >
        <div className="dialog-header">
          <h1 id="purchase-dialog-title">
            {editingId === null ? '新規仕入れ登録' : '仕入れデータの編集'}
          </h1>
          <button
            type="button"
            className="dialog-close"
            onClick={closeDialog}
            aria-label="閉じる"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="dialog-body">
            <div className="form-field">
              <label htmlFor="f-date">日付 *</label>
              <input
                id="f-date"
                type="date"
                required
                value={form.purchaseDate}
                onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="f-supplier">仕入先</label>
              <input
                id="f-supplier"
                type="text"
                placeholder="例: カメラのキタムラ、ハードオフ"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="f-brand">ブランド</label>
              <input
                id="f-brand"
                type="text"
                placeholder="例: Nikon, Canon, Sony"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="f-qty">個数 *</label>
              <input
                id="f-qty"
                type="number"
                min={0}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
              />
            </div>

            <div className="form-field full">
              <label htmlFor="f-item">商品名 *</label>
              <input
                id="f-item"
                type="text"
                required
                placeholder="例: Nikon FM2 Black Body (後期型)"
                value={form.itemName}
                onChange={(e) => setForm({ ...form, itemName: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="f-price-jpy">仕入価格 (円) *</label>
              <input
                id="f-price-jpy"
                type="number"
                min={0}
                required
                value={form.purchasePriceJpy}
                onChange={(e) =>
                  setForm({ ...form, purchasePriceJpy: Number(e.target.value) })
                }
              />
            </div>

            <div className="form-field">
              <label htmlFor="f-price-usd">販売予定価格 (ドル)</label>
              <input
                id="f-price-usd"
                type="number"
                min={0}
                step="0.01"
                placeholder="例: 320.00"
                value={form.expectedSalePriceUsd ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    expectedSalePriceUsd:
                      e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              />
            </div>

            <div className="form-field">
              <label htmlFor="f-asin">ASIN</label>
              <input
                id="f-asin"
                type="text"
                placeholder="例: B0001869T0"
                value={form.asin}
                onChange={(e) => setForm({ ...form, asin: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="f-sku">SKU</label>
              <input
                id="f-sku"
                type="text"
                placeholder="例: NK-FM2-BK-032"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </div>

            <div className="form-field full">
              <label htmlFor="f-url-us">商品ページ（アメリカ）</label>
              <input
                id="f-url-us"
                type="text"
                placeholder="https://www.amazon.com/dp/..."
                value={form.productUrlUs}
                onChange={(e) => setForm({ ...form, productUrlUs: e.target.value })}
              />
            </div>

            <div className="form-field full">
              <label htmlFor="f-url-jp">商品ページ（日本）</label>
              <input
                id="f-url-jp"
                type="text"
                placeholder="https://www.amazon.co.jp/dp/..."
                value={form.productUrlJp}
                onChange={(e) => setForm({ ...form, productUrlJp: e.target.value })}
              />
            </div>

            <div className="form-field full">
              <label htmlFor="f-kitamura">キタムラ他</label>
              <input
                id="f-kitamura"
                type="text"
                placeholder="URLまたは仕入元メモ"
                value={form.kitamuraOther}
                onChange={(e) => setForm({ ...form, kitamuraOther: e.target.value })}
              />
            </div>

            <div className="form-field full">
              <label htmlFor="f-memo">メモ</label>
              <textarea
                id="f-memo"
                rows={2}
                placeholder="外観・付属品・検品結果など"
                value={form.memo}
                onChange={(e) => setForm({ ...form, memo: e.target.value })}
              />
            </div>

            <div className="form-field full">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.sold}
                  onChange={(e) => setForm({ ...form, sold: e.target.checked })}
                />
                販売済として暗転表示する
              </label>
            </div>
          </div>

          <div className="dialog-footer">
            <button type="button" className="btn btn-secondary" onClick={closeDialog}>
              キャンセル
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? '保存中...' : editingId === null ? '登録する' : '更新する'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
