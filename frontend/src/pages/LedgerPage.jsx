import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ApiError,
  adjustPurchaseQuantity,
  createPurchase,
  deletePurchase,
  fetchPurchases,
  getErrorMessage,
  togglePurchaseSold,
  updatePurchase,
} from '../api.js';
import { useAuth } from '../useAuth.js';
import { HeaderBar } from '../components/HeaderBar.jsx';
import { KpiSummary } from '../components/KpiSummary.jsx';
import { PeriodBar } from '../components/PeriodBar.jsx';
import { PurchaseFormDialog } from '../components/PurchaseFormDialog.jsx';
import { PurchaseTable } from '../components/PurchaseTable.jsx';
import { StatusBanner } from '../components/StatusBanner.jsx';
import { validatePurchaseForm } from '../validation.js';

const INITIAL_NOW = new Date();
const TODAY = INITIAL_NOW.toISOString().slice(0, 10);
const INITIAL_YEAR = INITIAL_NOW.getFullYear();
const INITIAL_MONTH = INITIAL_NOW.getMonth() + 1;
const INITIAL_DAY = INITIAL_NOW.getDate();

function emptyForm(defaultDate) {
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

export function LedgerPage() {
  const { clearAuth } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [periodMode, setPeriodMode] = useState('month');
  const [selectedYear, setSelectedYear] = useState(INITIAL_YEAR);
  const [selectedMonth, setSelectedMonth] = useState(INITIAL_MONTH);
  const [soldFilter, setSoldFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [usdRate, setUsdRate] = useState(160.0);

  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(() => location.state?.notice ?? null);
  const [busyIds, setBusyIds] = useState(() => new Set());

  const dialogRef = useRef(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyForm(TODAY));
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

  useEffect(() => {
    if (location.state?.notice) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const loadPurchases = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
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
      if (e instanceof ApiError && e.status === 401) {
        handleUnauthorized();
        return;
      }
      setError(getErrorMessage(e, '仕入れ一覧データの読み込みに失敗しました。'));
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized, periodMode, selectedYear, selectedMonth, searchText]);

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
      if (p.expectedSalePriceUsd !== null && p.expectedSalePriceUsd !== undefined) {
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
    const list = [];
    for (let y = 2025; y <= 2035; y += 1) {
      list.push(y);
    }
    return list;
  }, []);

  const shiftPeriod = (direction) => {
    if (periodMode === 'year') {
      setSelectedYear((y) => Math.min(2035, Math.max(2025, y + direction)));
      return;
    }
    if (periodMode === 'month') {
      const nextMonth = selectedMonth + direction;
      if (nextMonth < 1) {
        if (selectedYear > 2025) {
          setSelectedYear((y) => y - 1);
          setSelectedMonth(12);
        }
      } else if (nextMonth > 12) {
        if (selectedYear < 2035) {
          setSelectedYear((y) => y + 1);
          setSelectedMonth(1);
        }
      } else {
        setSelectedMonth(nextMonth);
      }
    }
  };

  const withBusy = async (id, fn, fallbackError = 'データの更新に失敗しました。') => {
    setBusyIds((prev) => new Set(prev).add(id));
    setError(null);
    try {
      await fn();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        handleUnauthorized();
        return;
      }
      setNotice(null);
      setError(getErrorMessage(e, fallbackError));
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleToggleSold = (purchase) => {
    void withBusy(
      purchase.id,
      async () => {
        const updated = await togglePurchaseSold(purchase.id, !purchase.sold);
        setPurchases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setNotice(
          `「${updated.itemName}」を${updated.sold ? '販売済（暗転）' : '未販売'}に変更しました。`,
        );
      },
      '販売ステータスの更新に失敗しました。',
    );
  };

  const handleAdjustQuantity = (purchase, delta) => {
    if (delta < 0 && purchase.quantity <= 0) return;
    void withBusy(
      purchase.id,
      async () => {
        const updated = await adjustPurchaseQuantity(purchase.id, delta);
        setPurchases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        const soldSuffix = updated.quantity === 0 && updated.sold ? '（在庫0のため販売済に更新）' : '';
        setNotice(`「${updated.itemName}」の在庫数を ${updated.quantity} に更新しました。${soldSuffix}`);
      },
      '在庫数の更新に失敗しました。',
    );
  };

  const handleDelete = (purchase) => {
    if (!window.confirm(`「${purchase.itemName}」を削除しますか？`)) return;
    void withBusy(
      purchase.id,
      async () => {
        await deletePurchase(purchase.id);
        setPurchases((prev) => prev.filter((p) => p.id !== purchase.id));
        setNotice(`「${purchase.itemName}」を削除しました。`);
      },
      '削除処理に失敗しました。',
    );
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
    setFormError(null);
    setFieldErrors({});
    dialogRef.current?.showModal();
  };

  const openEditDialog = (purchase) => {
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
    setFormError(null);
    setFieldErrors({});
    dialogRef.current?.showModal();
  };

  const closeDialog = () => {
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

  const syncPeriodToDate = (dateStr) => {
    const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(String(dateStr ?? ''));
    if (!match) return false;
    const itemYear = Number(match[1]);
    const itemMonth = Number(match[2]);
    if (periodMode === 'month' && (itemYear !== selectedYear || itemMonth !== selectedMonth)) {
      if (itemYear >= 2025 && itemYear <= 2035) {
        setSelectedYear(itemYear);
        setSelectedMonth(itemMonth);
      } else {
        setPeriodMode('all');
      }
      return true;
    }
    if (periodMode === 'year' && itemYear !== selectedYear) {
      if (itemYear >= 2025 && itemYear <= 2035) {
        setSelectedYear(itemYear);
      } else {
        setPeriodMode('all');
      }
      return true;
    }
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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

      if (editingId === null) {
        const created = await createPurchase(payload);
        closeDialog();
        const periodChanged = syncPeriodToDate(created.purchaseDate);
        if (!periodChanged) {
          await loadPurchases();
        }
        setNotice(`「${created.itemName}」を登録しました。`);
      } else {
        const updated = await updatePurchase(editingId, payload);
        closeDialog();
        const periodChanged = syncPeriodToDate(updated.purchaseDate);
        if (!periodChanged) {
          await loadPurchases();
        }
        setNotice(`「${updated.itemName}」を更新しました。`);
      }
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        closeDialog();
        handleUnauthorized();
        return false;
      }
      if (err instanceof ApiError && err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(getErrorMessage(err, '保存処理に失敗しました。'));
      return false;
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
    const escape = (val) => {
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
    setNotice(`${filteredPurchases.length} 件のデータを CSV 出力しました。`);
  };

  const periodHeading =
    periodMode === 'month'
      ? `${selectedYear}年${selectedMonth}月`
      : periodMode === 'year'
        ? `${selectedYear}年（年間）`
        : '全期間';

  return (
    <div className="app-shell">
      <HeaderBar
        searchText={searchText}
        usdRate={usdRate}
        onSearchChange={setSearchText}
        onUsdRateChange={setUsdRate}
        onExportCsv={handleExportCsv}
        onOpenCreate={openCreateDialog}
      />

      <main className="main-content">
        <PeriodBar
          periodMode={periodMode}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          yearOptions={yearOptions}
          periodHeading={periodHeading}
          totalCount={purchases.length}
          onPeriodModeChange={setPeriodMode}
          onYearChange={setSelectedYear}
          onMonthChange={setSelectedMonth}
          onShiftPeriod={shiftPeriod}
        />

        <StatusBanner
          type="success"
          message={notice}
          onClose={() => setNotice(null)}
        />

        <StatusBanner
          type="error"
          message={error}
          onRetry={() => void loadPurchases()}
          onClose={() => setError(null)}
        />

        <KpiSummary
          periodHeading={periodHeading}
          usdRate={usdRate}
          totalItems={kpi.totalItems}
          totalQty={kpi.totalQty}
          activeQty={kpi.activeQty}
          soldCount={kpi.soldCount}
          totalCostJpy={kpi.totalCostJpy}
          totalExpectedUsd={kpi.totalExpectedUsd}
          estimatedProfitJpy={kpi.estimatedProfitJpy}
          profitMargin={kpi.profitMargin}
        />

        <PurchaseTable
          periodHeading={periodHeading}
          purchases={filteredPurchases}
          totalCount={purchases.length}
          activeCount={kpi.activeCount}
          soldCount={kpi.soldCount}
          soldFilter={soldFilter}
          loading={loading}
          busyIds={busyIds}
          onSoldFilterChange={setSoldFilter}
          onToggleSold={handleToggleSold}
          onAdjustQuantity={handleAdjustQuantity}
          onEdit={openEditDialog}
          onDelete={handleDelete}
        />
      </main>

      <PurchaseFormDialog
        dialogRef={dialogRef}
        editingId={editingId}
        form={form}
        saving={saving}
        formError={formError}
        fieldErrors={fieldErrors}
        onChange={setForm}
        onClearFieldError={handleClearFieldError}
        onClose={closeDialog}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
