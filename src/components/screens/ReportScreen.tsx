import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  ChevronDown,
  PieChart,
  X,
} from 'lucide-react';
import type { Category, Transaction, UserProfile } from '../../types/finance';
import { formatCurrency, formatMonthLabel } from '../../lib/format';
import { DonutChart, type ChartSlice } from '../ui/DonutChart';
import { IconBadge } from '../ui/IconBadge';
import { MoneyDisplay } from '../ui/MoneyDisplay';

interface ReportScreenProps {
  profile: UserProfile;
  categories: Category[];
  transactions: Transaction[];
  selectedMonth: string;
  availableMonths: string[];
  initialSegment?: 'expense' | 'income';
  onSelectMonth: (month: string) => void;
  onBack: () => void;
}

export const ReportScreen: React.FC<ReportScreenProps> = ({
  profile,
  categories,
  transactions,
  selectedMonth,
  availableMonths,
  initialSegment = 'expense',
  onSelectMonth,
  onBack,
}) => {
  const [segment, setSegment] = useState<'expense' | 'income'>(initialSegment);
  const [chartMode, setChartMode] = useState<'donut' | 'bar'>('donut');
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const monthTx = useMemo(
    () =>
      transactions.filter(
        (t) => t.date.startsWith(selectedMonth) && t.type === segment
      ),
    [transactions, selectedMonth, segment]
  );

  const totalAmount = useMemo(
    () => monthTx.reduce((sum, t) => sum + t.amount, 0),
    [monthTx]
  );

  const categoryRows = useMemo(() => {
    const grouped = new Map<string, number>();
    for (const tx of monthTx) {
      grouped.set(tx.categoryId, (grouped.get(tx.categoryId) ?? 0) + tx.amount);
    }

    const rows = Array.from(grouped.entries()).map(([catId, amount]) => {
      const cat = categories.find((c) => c.id === catId);
      const sharePct = totalAmount > 0 ? (amount / totalAmount) * 100 : 0;
      const prev = cat?.lastMonthTotal ?? amount;
      const vsLastMonthPct = prev > 0 ? ((amount - prev) / prev) * 100 : 0;

      return {
        id: catId,
        name: cat?.name ?? 'Other',
        icon: cat?.icon ?? 'layers',
        color: cat?.color ?? '#9A9AA6',
        isStriped: cat?.slug === 'cafes',
        amount,
        sharePct,
        vsLastMonthPct,
      };
    });

    return rows.sort((a, b) => b.amount - a.amount);
  }, [monthTx, categories, totalAmount]);

  const slices: ChartSlice[] = useMemo(
    () =>
      categoryRows.map((r) => ({
        id: r.id,
        name: r.name,
        amount: r.amount,
        percent: r.sharePct,
        color: r.color,
        isStriped: r.isStriped,
      })),
    [categoryRows]
  );

  const filteredCategoryTransactions = useMemo(
    () =>
      selectedCategoryId
        ? monthTx.filter((t) => t.categoryId === selectedCategoryId)
        : [],
    [monthTx, selectedCategoryId]
  );

  return (
    <div
      className="inner-screen"
      style={{
        padding: 'calc(16px + env(safe-area-inset-top, 0px)) 20px 24px',
      }}
    >
      {/* Top Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              border: 0,
              background: 'transparent',
              color: 'var(--ink-900)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <h1
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 600,
              color: 'var(--ink-900)',
            }}
          >
            Report
          </h1>
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setShowMonthDropdown((s) => !s)}
            style={{
              height: 40,
              padding: '0 16px',
              borderRadius: 999,
              border: '1px solid var(--line)',
              background: 'var(--surface)',
              boxShadow: 'var(--shadow-sm)',
              color: 'var(--ink-900)',
              fontSize: 13,
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {formatMonthLabel(selectedMonth)}
            <ChevronDown size={15} />
          </button>

          {showMonthDropdown && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 46,
                minWidth: 176,
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                borderRadius: 18,
                padding: 6,
                boxShadow: 'var(--shadow-lg)',
                zIndex: 30,
              }}
            >
              {availableMonths.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    onSelectMonth(m);
                    setShowMonthDropdown(false);
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: 0,
                    textAlign: 'left',
                    fontSize: 13,
                    fontWeight: m === selectedMonth ? 600 : 500,
                    background:
                      m === selectedMonth ? 'var(--primary-50)' : 'transparent',
                    color:
                      m === selectedMonth ? 'var(--primary-600)' : 'var(--ink-900)',
                  }}
                >
                  {formatMonthLabel(m)}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Segmented Control (Expenses | Income) */}
      <div
        role="tablist"
        aria-label="Report type"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          padding: 4,
          borderRadius: 999,
          background: 'var(--line)',
          height: 48,
          marginBottom: 22,
        }}
      >
        {(['expense', 'income'] as const).map((tab) => {
          const isActive = segment === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setSegment(tab);
                setSelectedCategoryId(null);
              }}
              style={{
                border: 0,
                borderRadius: 999,
                background: isActive ? 'var(--surface)' : 'transparent',
                boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
                color: isActive ? 'var(--ink-900)' : 'var(--ink-500)',
                fontSize: 14,
                fontWeight: isActive ? 600 : 500,
                transition: 'all 0.2s ease',
              }}
            >
              {tab === 'expense' ? 'Expenses' : 'Income'}
            </button>
          );
        })}
      </div>

      {/* Section Title + Chart Mode Toggle */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 17,
            fontWeight: 600,
            color: 'var(--ink-900)',
          }}
        >
          {segment === 'expense' ? 'Expenses Report' : 'Income Report'}
        </h2>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: 4,
            borderRadius: 999,
            background: 'var(--surface)',
            border: '1px solid var(--line)',
          }}
        >
          <button
            type="button"
            onClick={() => setChartMode('bar')}
            aria-label="Bar chart view"
            aria-pressed={chartMode === 'bar'}
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: 0,
              background:
                chartMode === 'bar' ? 'var(--primary-500)' : 'transparent',
              color: chartMode === 'bar' ? '#FFFFFF' : 'var(--ink-500)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <BarChart3 size={16} />
          </button>

          <button
            type="button"
            onClick={() => setChartMode('donut')}
            aria-label="Donut chart view"
            aria-pressed={chartMode === 'donut'}
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: 0,
              background:
                chartMode === 'donut' ? 'var(--primary-500)' : 'transparent',
              color: chartMode === 'donut' ? '#FFFFFF' : 'var(--ink-500)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <PieChart size={16} />
          </button>
        </div>
      </div>

      {/* Donut or Bar Chart */}
      <DonutChart
        slices={slices}
        totalAmount={totalAmount}
        centerLabel={segment === 'expense' ? 'Total Expenses' : 'Total Income'}
        currency={profile.currency}
        mode={chartMode}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
      />

      {/* Selected Category Drilldown Chip */}
      {selectedCategoryId && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            background: 'var(--primary-50)',
            borderColor: 'var(--primary-300)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <strong style={{ fontSize: 13, color: 'var(--primary-600)' }}>
              Category Drilldown ({filteredCategoryTransactions.length} items)
            </strong>
            <button
              type="button"
              onClick={() => setSelectedCategoryId(null)}
              aria-label="Clear category filter"
              style={{
                border: 0,
                background: 'none',
                color: 'var(--primary-600)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
          {filteredCategoryTransactions.map((tx) => (
            <div
              key={tx.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 13,
                padding: '4px 0',
                color: 'var(--ink-700)',
              }}
            >
              <span>{tx.title}</span>
              <strong>{formatCurrency(tx.amount, profile.currency)}</strong>
            </div>
          ))}
        </div>
      )}

      {/* All Expenses / Income Summary Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
          padding: '0 2px',
        }}
      >
        <span style={{ fontSize: 13, color: 'var(--ink-500)', fontWeight: 500 }}>
          {segment === 'expense' ? 'All Expenses' : 'All Income'}
        </span>
        <span style={{ fontSize: 14, color: 'var(--ink-500)' }}>
          Total{' '}
          <strong style={{ fontSize: 16, color: 'var(--ink-900)' }}>
            <MoneyDisplay amount={totalAmount} currency={profile.currency} />
          </strong>
        </span>
      </div>

      {/* Category Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {categoryRows.map((row) => {
          // UI_Design.md §14 rule: increased spending = warning/amber-red; decreased spending = green
          const isUnfavorable =
            segment === 'expense' ? row.vsLastMonthPct > 0 : row.vsLastMonthPct < 0;
          const badgeBg =
            Math.abs(row.vsLastMonthPct) < 0.5
              ? 'var(--bg)'
              : isUnfavorable
              ? 'rgba(240, 121, 90, 0.14)'
              : 'rgba(47, 179, 109, 0.14)';
          const badgeColor =
            Math.abs(row.vsLastMonthPct) < 0.5
              ? 'var(--ink-500)'
              : isUnfavorable
              ? '#D95338'
              : '#229A59';

          return (
            <button
              key={row.id}
              type="button"
              className="card"
              onClick={() =>
                setSelectedCategoryId(
                  selectedCategoryId === row.id ? null : row.id
                )
              }
              style={{
                textAlign: 'left',
                width: '100%',
                borderColor:
                  selectedCategoryId === row.id
                    ? 'var(--primary-500)'
                    : 'var(--line)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 12,
                }}
              >
                <IconBadge icon={row.icon} color={row.color} size={46} />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      gap: 8,
                      marginBottom: 4,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 15,
                        fontWeight: 600,
                        color: 'var(--ink-900)',
                      }}
                    >
                      {row.name}
                    </span>
                    <span
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: 'var(--ink-900)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatCurrency(row.amount, profile.currency)}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12,
                      color: 'var(--ink-500)',
                    }}
                  >
                    <span>{row.sharePct.toFixed(1).replace(/\.0$/, '')}% of total</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: badgeBg,
                          color: badgeColor,
                          fontWeight: 600,
                          fontSize: 11,
                        }}
                      >
                        {row.vsLastMonthPct > 0 ? '+' : ''}
                        {Math.round(row.vsLastMonthPct)}%
                      </span>
                      <span>vs last month</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Category Progress Bar */}
              <div
                style={{
                  height: 8,
                  borderRadius: 999,
                  background: `${row.color}24`,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, Math.max(6, row.sharePct))}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: row.color,
                    transition: 'width 0.5s ease-out',
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
