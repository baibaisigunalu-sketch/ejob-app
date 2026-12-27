interface KpiSummaryProps {
  periodHeading: string;
  usdRate: number;
  totalItems: number;
  totalQty: number;
  activeQty: number;
  soldCount: number;
  totalCostJpy: number;
  totalExpectedUsd: number;
  estimatedProfitJpy: number;
  profitMargin: number;
}

function formatJpy(value: number): string {
  return `¥${Math.round(value).toLocaleString('ja-JP')}`;
}

function formatUsd(value: number): string {
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function KpiSummary({
  periodHeading,
  usdRate,
  totalItems,
  totalQty,
  activeQty,
  soldCount,
  totalCostJpy,
  totalExpectedUsd,
  estimatedProfitJpy,
  profitMargin,
}: KpiSummaryProps) {
  return (
    <section className="kpi-grid" aria-label="集計サマリー">
      <div className="kpi-card">
        <span className="kpi-label">{periodHeading} の在庫・件数</span>
        <span className="kpi-value">{totalQty} 点</span>
        <div className="kpi-sub">
          <span className="kpi-pill blue">未販売在庫 {activeQty}点</span>
          <span className="kpi-pill slate">販売済 {soldCount}件</span>
        </div>
      </div>

      <div className="kpi-card">
        <span className="kpi-label">仕入総額 (JPY)</span>
        <span className="kpi-value">{formatJpy(totalCostJpy)}</span>
        <div className="kpi-sub">
          <span>登録レコード {totalItems}件</span>
        </div>
      </div>

      <div className="kpi-card">
        <span className="kpi-label">販売予定総額 (USD)</span>
        <span className="kpi-value">{formatUsd(totalExpectedUsd)}</span>
        <div className="kpi-sub">
          <span>円換算 {formatJpy(totalExpectedUsd * usdRate)}</span>
        </div>
      </div>

      <div className="kpi-card">
        <span className="kpi-label">見込粗利（為替 ¥{usdRate.toFixed(1)} 換算）</span>
        <span className="kpi-value">{formatJpy(estimatedProfitJpy)}</span>
        <div className="kpi-sub">
          <span className="kpi-pill green">見込粗利率 {profitMargin.toFixed(1)}%</span>
        </div>
      </div>
    </section>
  );
}
