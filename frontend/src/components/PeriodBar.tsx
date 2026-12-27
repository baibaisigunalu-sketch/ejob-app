import type { PeriodMode } from '../types';

interface PeriodBarProps {
  periodMode: PeriodMode;
  selectedYear: number;
  selectedMonth: number;
  yearOptions: number[];
  periodHeading: string;
  totalCount: number;
  onPeriodModeChange: (mode: PeriodMode) => void;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  onShiftPeriod: (direction: -1 | 1) => void;
}

export function PeriodBar({
  periodMode,
  selectedYear,
  selectedMonth,
  yearOptions,
  periodHeading,
  totalCount,
  onPeriodModeChange,
  onYearChange,
  onMonthChange,
  onShiftPeriod,
}: PeriodBarProps) {
  return (
    <section className="period-bar" aria-label="表示期間の切り替え">
      <div className="period-left">
        <div className="segmented" role="group" aria-label="集計単位">
          <button
            type="button"
            className={periodMode === 'month' ? 'active' : ''}
            onClick={() => onPeriodModeChange('month')}
          >
            月別
          </button>
          <button
            type="button"
            className={periodMode === 'year' ? 'active' : ''}
            onClick={() => onPeriodModeChange('year')}
          >
            年間別
          </button>
          <button
            type="button"
            className={periodMode === 'all' ? 'active' : ''}
            onClick={() => onPeriodModeChange('all')}
          >
            すべて
          </button>
        </div>

        {periodMode !== 'all' && (
          <div className="period-nav">
            <button
              type="button"
              className="nav-arrow"
              onClick={() => onShiftPeriod(-1)}
              aria-label={periodMode === 'month' ? '前の月' : '前の年'}
            >
              ‹
            </button>
            <select
              className="period-select"
              value={selectedYear}
              onChange={(e) => onYearChange(Number(e.target.value))}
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
                onChange={(e) => onMonthChange(Number(e.target.value))}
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
              onClick={() => onShiftPeriod(1)}
              aria-label={periodMode === 'month' ? '次の月' : '次の年'}
            >
              ›
            </button>
          </div>
        )}
      </div>

      <span className="period-label">
        表示期間: <strong>{periodHeading}</strong>（{totalCount}件）
      </span>
    </section>
  );
}
