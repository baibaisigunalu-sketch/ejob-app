import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  adjustPurchaseQuantity,
  createPurchase,
  deletePurchase,
  fetchPurchases,
  togglePurchaseSold,
  updatePurchase,
} from './api';
import { HeaderBar } from './components/HeaderBar';
import { KpiSummary } from './components/KpiSummary';
import { LoginScreen } from './components/LoginScreen';
import { PeriodBar } from './components/PeriodBar';
import { PurchaseFormDialog } from './components/PurchaseFormDialog';
import { PurchaseTable } from './components/PurchaseTable';
import type { AuthUser, PeriodMode, Purchase, PurchasePayload, SoldFilter } from './types';
import './App.css';

const INITIAL_NOW = new Date();
const TODAY = INITIAL_NOW.toISOString().slice(0, 10);
const INITIAL_YEAR = INITIAL_NOW.getFullYear();
const INITIAL_MONTH = INITIAL_NOW.getMonth() + 1;
const INITIAL_DAY = INITIAL_NOW.getDate();
const AUTH_STORAGE_KEY = 'ejob_auth_user';

function loadStoredUser(): AuthUser | null {
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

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

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredUser());
  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const [selectedYear, setSelectedYear] = useState<number>(INITIAL_YEAR);
  const [selectedMonth, setSelectedMonth] = useState<number>(INITIAL_MONTH);
  const [soldFilter, setSoldFilter] = useState<SoldFilter>('all');
  const [searchText, setSearchText] = useState<string>('');
  const [usdRate, setUsdRate] = useState<number>(160.0);

  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PurchasePayload>(() => emptyForm(TODAY));
  const [saving, setSaving] = useState<boolean>(false);

  const handleLoginSuccess = (loggedInUser: AuthUser) => {
    setUser(loggedInUser);
    try {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(loggedInUser));
    } catch {
      // ignore storage errors
    }
  };

  const handleLogout = () => {
    setUser(null);
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const loadPurchases = useCallback(async () => {
    if (!user) return;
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
  }, [user, periodMode, selectedYear, selectedMonth, searchText]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => {
      void loadPurchases();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [user, loadPurchases]);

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
    for (let y = 2025; y <= 2035; y += 1) {
      list.push(y);
    }
    return list;
  }, []);

  if (!user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const shiftPeriod = (direction: -1 | 1) => {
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
      <HeaderBar
        user={user}
        searchText={searchText}
        usdRate={usdRate}
        onSearchChange={setSearchText}
        onUsdRateChange={setUsdRate}
        onExportCsv={handleExportCsv}
        onOpenCreate={openCreateDialog}
        onLogout={handleLogout}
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

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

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
        onChange={setForm}
        onClose={closeDialog}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
