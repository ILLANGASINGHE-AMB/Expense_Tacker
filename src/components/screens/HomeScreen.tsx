import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  CreditCard,
  History,
  Info,
  Pin,
  Sparkles,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import type {
  Account,
  Category,
  Transaction,
  UserProfile,
} from '../../types/finance';
import {
  formatCurrency,
  formatLongDate,
  formatMonthLabel,
} from '../../lib/format';
import { MoneyDisplay } from '../ui/MoneyDisplay';
import { IconBadge } from '../ui/IconBadge';

interface HomeScreenProps {
  profile: UserProfile;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  selectedMonth: string;
  availableMonths: string[];
  onSelectMonth: (m: string) => void;
  onNavigateReport: (tab: 'expense' | 'income') => void;
  onOpenAiInsights: () => void;
  onOpenAddTransaction: () => void;
  onTogglePin: (txId: string) => void;
  onDeleteTransaction: (txId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  accounts,
  categories,
  transactions,
  selectedMonth,
  availableMonths,
  onSelectMonth,
  onNavigateReport,
  onOpenAiInsights,
  onOpenAddTransaction,
  onTogglePin,
  onDeleteTransaction,
}) => {
  const [showCompactHeader, setShowCompactHeader] = useState(false);
  const [showMonthMenu, setShowMonthMenu] = useState(false);
  const [showBellPopover, setShowBellPopover] = useState(false);
  const [unreadBell, setUnreadBell] = useState(true);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortByAmount, setSortByAmount] = useState(false);
  const [periodOnly, setPeriodOnly] = useState(true);
  const [tooltipKey, setTooltipKey] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setShowCompactHeader(window.scrollY > 175);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + a.balance, 0),
    [accounts]
  );

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const monthIncome = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );

  const monthExpenses = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );

  const visibleTransactions = useMemo(() => {
    let list = periodOnly ? [...monthTransactions] : [...transactions];
    if (pinnedOnly) {
      list = list.filter((t) => t.isPinned);
    }
    if (sortByAmount) {
      list.sort((a, b) => b.amount - a.amount);
    } else {
      list.sort((a, b) => b.date.localeCompare(a.date));
    }
    return list;
  }, [monthTransactions, transactions, periodOnly, pinnedOnly, sortByAmount]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of visibleTransactions) {
      const group = map.get(tx.date) ?? [];
      group.push(tx);
      map.set(tx.date, group);
    }
    return Array.from(map.entries());
  }, [visibleTransactions]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );
  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  const weeklyDelta = 784;
  const initials = profile.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div>
      {showCompactHeader && (
        <div className="sticky-balance-bar" aria-live="polite">
          <span style={{ fontSize: 13, color: 'var(--ink-500)', fontWeight: 500 }}>
            Current Balance
          </span>
          <span style={{ fontSize: 18, color: 'var(--ink-900)' }}>
            <MoneyDisplay amount={totalBalance} currency={profile.currency} />
          </span>
        </div>
      )}

      {/* Gradient Hero Header */}
      <header className="hero-header">
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 24,
          }}
        >
          {/* Avatar + Purple Wallet Badge */}
          <div style={{ position: 'relative', width: 48, height: 48 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                border: '2px solid rgba(255,255,255,0.9)',
                background: 'linear-gradient(135deg, #FDE68A, #FCA5A5)',
                color: '#1E1B4B',
                fontWeight: 700,
                fontSize: 16,
                display: 'grid',
                placeItems: 'center',
              }}
              aria-label={`Signed in as ${profile.fullName}`}
            >
              {initials}
            </div>
            <span
              style={{
                position: 'absolute',
                right: -2,
                bottom: -2,
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
              }}
              aria-hidden="true"
            >
              <Wallet size={11} color="#7C4DFF" strokeWidth={2.5} />
            </span>
          </div>

          {/* Month Picker Pill */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowMonthMenu((v) => !v)}
              style={{
                height: 40,
                padding: '0 16px',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.22)',
                background: 'rgba(255,255,255,0.18)',
                backdropFilter: 'blur(10px)',
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 500,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
              aria-expanded={showMonthMenu}
              aria-label="Select month"
            >
              {formatMonthLabel(selectedMonth)}
              <ChevronDown size={15} />
            </button>

            {showMonthMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: 46,
                  left: '50%',
                  transform: 'translateX(-50%)',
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
                      setShowMonthMenu(false);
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

          {/* Notification Bell */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => {
                setShowBellPopover((s) => !s);
                setUnreadBell(false);
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.22)',
                background: 'rgba(255,255,255,0.18)',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                position: 'relative',
              }}
              aria-label="Notifications"
            >
              <Bell size={19} fill="currentColor" />
              {unreadBell && (
                <span
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 11,
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#E5384F',
                    border: '1.5px solid #FFFFFF',
                  }}
                />
              )}
            </button>

            {showBellPopover && (
              <div
                style={{
                  position: 'absolute',
                  top: 50,
                  right: 0,
                  width: 268,
                  background: 'var(--surface)',
                  color: 'var(--ink-900)',
                  borderRadius: 20,
                  border: '1px solid var(--line)',
                  padding: 14,
                  boxShadow: 'var(--shadow-lg)',
                  zIndex: 35,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  Smart Alerts
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--ink-500)',
                    lineHeight: '18px',
                    marginBottom: 10,
                  }}
                >
                  ✨ Gemini AI detected Groceries trending +12% vs last month. Tap
                  your insight banner for saving ideas.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowBellPopover(false);
                    onOpenAiInsights();
                  }}
                  style={{
                    width: '100%',
                    height: 36,
                    borderRadius: 999,
                    border: 0,
                    background: 'var(--primary-100)',
                    color: 'var(--primary-600)',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  Open Gemini Forecast
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Centered Balance Display */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: 'rgba(255,255,255,0.85)',
              marginBottom: 6,
            }}
          >
            Current Balance
          </div>
          <div
            style={{
              fontSize: 'clamp(34px, 9.5vw, 42px)',
              lineHeight: 1.15,
              letterSpacing: '-0.025em',
              marginBottom: 12,
            }}
            aria-live="polite"
          >
            <MoneyDisplay amount={totalBalance} currency={profile.currency} />
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 14px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.18)',
              fontSize: 13,
              fontWeight: 500,
              color: 'rgba(255,255,255,0.95)',
            }}
          >
            <ArrowUpRight size={14} color="#86EFAC" />
            {formatCurrency(weeklyDelta, profile.currency, {
              signed: true,
              maximumFractionDigits: 0,
            })}{' '}
            than last week
          </div>
        </div>
      </header>

      {/* Overlapping White Content Sheet */}
      <section className="home-sheet">
        {/* Section: Your Money */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <h2
              style={{
                margin: 0,
                fontSize: 17,
                fontWeight: 600,
                color: 'var(--ink-900)',
              }}
            >
              Your Money
            </h2>
            <button
              type="button"
              onClick={() =>
                setTooltipKey(tooltipKey === 'money' ? null : 'money')
              }
              style={{
                border: 0,
                background: 'none',
                padding: 2,
                color: 'var(--ink-500)',
                display: 'grid',
                placeItems: 'center',
              }}
              aria-label="About Your Money totals"
            >
              <Info size={15} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigateReport('expense')}
            style={{
              height: 30,
              padding: '0 12px',
              borderRadius: 999,
              border: '1px solid var(--line)',
              background: 'var(--surface)',
              color: 'var(--ink-500)',
              fontSize: 12,
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 2,
            }}
          >
            Details <ChevronRight size={14} />
          </button>
        </div>

        {tooltipKey === 'money' && (
          <div
            style={{
              marginBottom: 12,
              padding: '10px 14px',
              borderRadius: 14,
              background: 'var(--primary-50)',
              color: 'var(--ink-700)',
              fontSize: 12,
            }}
          >
            Totals reflect settled income and expenses for{' '}
            <strong>{formatMonthLabel(selectedMonth)}</strong>. Tap either card to
            explore category charts.
          </div>
        )}

        {/* 2-Column Stat Cards (Income & Expenses) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <button
            type="button"
            className="card"
            onClick={() => onNavigateReport('income')}
            style={{
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              transition: 'transform 0.15s ease',
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: '#E8F1FE',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ArrowDownRight size={20} color="#4A9AF0" />
            </div>
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  color: 'var(--ink-500)',
                  marginBottom: 4,
                }}
              >
                Income <Info size={12} />
              </div>
              <div style={{ fontSize: 20, color: 'var(--ink-900)' }}>
                <MoneyDisplay amount={monthIncome} currency={profile.currency} />
              </div>
            </div>
          </button>

          <button
            type="button"
            className="card"
            onClick={() => onNavigateReport('expense')}
            style={{
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              transition: 'transform 0.15s ease',
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: '#FDEBEE',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Wallet size={19} color="#E5384F" />
            </div>
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  color: 'var(--ink-500)',
                  marginBottom: 4,
                }}
              >
                Expenses <Info size={12} />
              </div>
              <div style={{ fontSize: 20, color: 'var(--ink-900)' }}>
                <MoneyDisplay amount={monthExpenses} currency={profile.currency} />
              </div>
            </div>
          </button>
        </div>

        {/* Insight Banner (Powered by Google Gemini AI) */}
        <button
          type="button"
          onClick={onOpenAiInsights}
          style={{
            width: '100%',
            height: 52,
            padding: '0 18px',
            borderRadius: 999,
            border: 0,
            background: 'var(--insight-bg)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 24,
            boxShadow: '0 8px 22px rgba(124, 77, 255, 0.20)',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            <Sparkles size={18} color="#A78BFA" />
            Your insight is ready
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 13,
              color: 'rgba(255,255,255,0.72)',
              fontWeight: 500,
            }}
          >
            Gemini AI <ChevronRight size={15} />
          </span>
        </button>

        {/* Transactions Toolbar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 14,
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
            Transactions
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={() => setPinnedOnly((p) => !p)}
              title="Filter pinned transactions"
              aria-label="Filter pinned transactions"
              aria-pressed={pinnedOnly}
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: '1px solid var(--line)',
                background: pinnedOnly ? 'var(--primary-100)' : 'var(--surface)',
                color: pinnedOnly ? 'var(--primary-600)' : 'var(--ink-500)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Pin size={15} />
            </button>

            <button
              type="button"
              onClick={() => setSortByAmount((s) => !s)}
              title="Toggle sort by amount or date"
              aria-label="Toggle sort order"
              aria-pressed={sortByAmount}
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: '1px solid var(--line)',
                background: sortByAmount ? 'var(--primary-100)' : 'var(--surface)',
                color: sortByAmount ? 'var(--primary-600)' : 'var(--ink-500)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <History size={15} />
            </button>

            <button
              type="button"
              onClick={() => setPeriodOnly((p) => !p)}
              style={{
                height: 32,
                padding: '0 12px',
                borderRadius: 999,
                border: 0,
                background: 'var(--primary-100)',
                color: 'var(--primary-600)',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {periodOnly ? 'For the Period' : 'All Dates'}
            </button>
          </div>
        </div>

        {/* Transactions List Grouped by Date */}
        {groupedByDate.length === 0 ? (
          <div
            className="card"
            style={{ textAlign: 'center', padding: '32px 20px' }}
          >
            <p style={{ margin: '0 0 14px', color: 'var(--ink-500)', fontSize: 14 }}>
              No transactions match this filter yet.
            </p>
            <button
              type="button"
              onClick={onOpenAddTransaction}
              style={{
                height: 44,
                padding: '0 20px',
                borderRadius: 999,
                border: 0,
                background: 'var(--primary-600)',
                color: '#FFFFFF',
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              Add your first transaction
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {groupedByDate.map(([dateStr, items]) => {
              const dailyNet = items.reduce(
                (sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount),
                0
              );

              return (
                <div key={dateStr}>
                  {/* Date Header Row */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12,
                      color: 'var(--ink-500)',
                      marginBottom: 10,
                      padding: '0 2px',
                    }}
                  >
                    <span>{formatLongDate(dateStr)}</span>
                    <span>
                      Total{' '}
                      <strong style={{ color: 'var(--ink-900)', fontWeight: 700 }}>
                        {formatCurrency(dailyNet, profile.currency, { signed: true })}
                      </strong>
                    </span>
                  </div>

                  {/* Day's Cards */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {items.map((tx) => {
                      const cat = categoryMap.get(tx.categoryId);
                      const acc = accountMap.get(tx.accountId);
                      const isIncome = tx.type === 'income';

                      return (
                        <div
                          key={tx.id}
                          className="card"
                          style={{
                            padding: '14px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 13,
                          }}
                        >
                          <IconBadge
                            icon={cat?.icon ?? 'wallet'}
                            color={cat?.color ?? '#7C4DFF'}
                          />

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 15,
                                fontWeight: 600,
                                color: 'var(--ink-900)',
                                marginBottom: 4,
                              }}
                            >
                              <span
                                style={{
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {tx.title}
                              </span>
                              {tx.isPinned && (
                                <Pin
                                  size={12}
                                  color="var(--primary-600)"
                                  aria-label="Pinned"
                                />
                              )}
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                gap: 8,
                                fontSize: 12,
                                color: 'var(--ink-500)',
                              }}
                            >
                              {acc && (
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                  }}
                                >
                                  <CreditCard size={12} color={acc.color} />
                                  {acc.name}
                                </span>
                              )}
                              {tx.tags.slice(0, 2).map((tag, idx) => (
                                <span
                                  key={tag}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                  }}
                                >
                                  {idx === 0 ? (
                                    <span
                                      style={{
                                        width: 6,
                                        height: 6,
                                        borderRadius: '50%',
                                        background: '#4A9AF0',
                                      }}
                                    />
                                  ) : (
                                    <User size={11} color="#2FB36D" />
                                  )}
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div
                              style={{
                                fontSize: 15,
                                fontWeight: 700,
                                color: isIncome ? 'var(--income)' : 'var(--expense)',
                                fontVariantNumeric: 'tabular-nums',
                                marginBottom: 3,
                              }}
                            >
                              {formatCurrency(
                                isIncome ? tx.amount : -tx.amount,
                                profile.currency,
                                { signed: true }
                              )}
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'flex-end',
                                gap: 6,
                                fontSize: 12,
                                color: 'var(--ink-500)',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {typeof tx.balanceAfter === 'number' && (
                                <span>
                                  {formatCurrency(tx.balanceAfter, profile.currency)}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => onTogglePin(tx.id)}
                                aria-label={tx.isPinned ? 'Unpin transaction' : 'Pin transaction'}
                                style={{
                                  border: 0,
                                  background: 'none',
                                  padding: 2,
                                  color: tx.isPinned
                                    ? 'var(--primary-600)'
                                    : 'var(--ink-300)',
                                }}
                              >
                                <Pin size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTransaction(tx.id)}
                                aria-label={`Delete ${tx.title}`}
                                style={{
                                  border: 0,
                                  background: 'none',
                                  padding: 2,
                                  color: 'var(--ink-300)',
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
