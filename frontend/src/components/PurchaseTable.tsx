import { Link } from 'react-router-dom';
import type { Purchase, SoldFilter } from '../types';

interface PurchaseTableProps {
  periodHeading: string;
  purchases: Purchase[];
  totalCount: number;
  activeCount: number;
  soldCount: number;
  soldFilter: SoldFilter;
  loading: boolean;
  busyIds: Set<number>;
  onSoldFilterChange: (filter: SoldFilter) => void;
  onToggleSold: (purchase: Purchase) => void;
  onAdjustQuantity: (purchase: Purchase, delta: number) => void;
  onEdit: (purchase: Purchase) => void;
  onDelete: (purchase: Purchase) => void;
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

export function PurchaseTable({
  periodHeading,
  purchases,
  totalCount,
  activeCount,
  soldCount,
  soldFilter,
  loading,
  busyIds,
  onSoldFilterChange,
  onToggleSold,
  onAdjustQuantity,
  onEdit,
  onDelete,
}: PurchaseTableProps) {
  return (
    <section className="table-card">
      <div className="table-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="販売ステータス絞り込み">
          <button
            type="button"
            role="tab"
            aria-selected={soldFilter === 'all'}
            className={`filter-tab ${soldFilter === 'all' ? 'active' : ''}`}
            onClick={() => onSoldFilterChange('all')}
          >
            すべて ({totalCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={soldFilter === 'active'}
            className={`filter-tab ${soldFilter === 'active' ? 'active' : ''}`}
            onClick={() => onSoldFilterChange('active')}
          >
            未販売 ({activeCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={soldFilter === 'sold'}
            className={`filter-tab ${soldFilter === 'sold' ? 'active' : ''}`}
            onClick={() => onSoldFilterChange('sold')}
          >
            販売済 ({soldCount})
          </button>
        </div>
        <span className="table-hint">
          左の「販売済」ボタン1クリックで行を暗転 / 個数の「−」「+」で在庫を即時増減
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
            ) : purchases.length === 0 ? (
              <tr>
                <td colSpan={15} className="empty-state">
                  {periodHeading} に該当する仕入れデータがありません。「+ 新規仕入れ登録」から追加できます。
                </td>
              </tr>
            ) : (
              purchases.map((p) => {
                const isBusy = busyIds.has(p.id);
                return (
                  <tr key={p.id} className={p.sold ? 'is-sold' : ''}>
                    <td>
                      <button
                        type="button"
                        className={`sold-toggle ${p.sold ? 'sold' : ''}`}
                        disabled={isBusy}
                        onClick={() => onToggleSold(p)}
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
                      <Link to={`/purchases/${p.id}`} className="item-name-text item-name-link">
                        {p.itemName}
                      </Link>
                    </td>
                    <td>
                      <div className="qty-stepper" aria-label={`${p.itemName} の在庫数`}>
                        <button
                          type="button"
                          className="qty-btn"
                          disabled={isBusy || p.quantity <= 0}
                          onClick={() => onAdjustQuantity(p, -1)}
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
                          onClick={() => onAdjustQuantity(p, 1)}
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
                        <Link to={`/purchases/${p.id}`} className="icon-action detail-link-btn">
                          詳細
                        </Link>
                        <button
                          type="button"
                          className="icon-action"
                          onClick={() => onEdit(p)}
                        >
                          編集
                        </button>
                        <button
                          type="button"
                          className="icon-action delete"
                          disabled={isBusy}
                          onClick={() => onDelete(p)}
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
  );
}
