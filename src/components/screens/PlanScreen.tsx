import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Info,
  MoreVertical,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { Budget, Goal, UserProfile } from '../../types/finance';
import { formatCurrency, formatTargetDate } from '../../lib/format';
import { IconBadge } from '../ui/IconBadge';
import { MoneyDisplay } from '../ui/MoneyDisplay';
import { ProgressRing } from '../ui/ProgressRing';

interface PlanScreenProps {
  profile: UserProfile;
  goals: Goal[];
  budgets: Budget[];
  onBack: () => void;
  onContributeGoal: (goalId: string, amount: number) => void;
  onDeleteGoal: (goalId: string) => void;
  onAddGoal: (goal: Omit<Goal, 'id'>) => void;
  onAddBudget: (budget: Omit<Budget, 'id'>) => void;
  onOpenAiInsights: () => void;
}

export const PlanScreen: React.FC<PlanScreenProps> = ({
  profile,
  goals,
  budgets,
  onBack,
  onContributeGoal,
  onDeleteGoal,
  onAddGoal,
  onAddBudget,
  onOpenAiInsights,
}) => {
  const [openMenuGoalId, setOpenMenuGoalId] = useState<string | null>(null);
  const [showAllGoals, setShowAllGoals] = useState(false);
  const [showCreateSheet, setShowCreateSheet] = useState<'goal' | 'budget' | null>(null);
  const [shareToast, setShareToast] = useState(false);

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [newSavedOrSpent, setNewSavedOrSpent] = useState('');
  const [newColor, setNewColor] = useState('#7C4DFF');
  const [newIcon, setNewIcon] = useState('palmtree');

  const displayedGoals = showAllGoals ? goals : goals.slice(0, 1);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseFloat(newTarget);
    const currentNum = parseFloat(newSavedOrSpent || '0');
    if (!newTitle.trim() || isNaN(targetNum) || targetNum <= 0) return;

    if (showCreateSheet === 'goal') {
      const clampedSaved = Math.min(targetNum, Math.max(0, currentNum));
      onAddGoal({
        title: newTitle.trim(),
        icon: newIcon,
        color: newColor,
        saved: clampedSaved,
        target: targetNum,
        expectedPacePct: 50,
        deadline: '2027-08-01',
        status: clampedSaved >= targetNum ? 'completed' : 'on_track',
      });
    } else if (showCreateSheet === 'budget') {
      onAddBudget({
        title: newTitle.trim(),
        icon: newIcon,
        color: newColor,
        spent: Math.max(0, currentNum),
        limit: targetNum,
      });
    }

    setNewTitle('');
    setNewTarget('');
    setNewSavedOrSpent('');
    setShowCreateSheet(null);
  };

  const handleShareSummary = () => {
    setShareToast(true);
    window.setTimeout(() => setShareToast(false), 2400);
  };

  return (
    <div
      className="inner-screen"
      style={{
        padding: 'calc(16px + env(safe-area-inset-top, 0px)) 20px 24px',
      }}
    >
      {/* Header: Back + My Plan | Black '+' + Ghost '↗' */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 22,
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
            My Plan
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => setShowCreateSheet('goal')}
            aria-label="Create Goal or Budget"
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              border: 0,
              background: 'var(--ink-900)',
              color: 'var(--surface)',
              display: 'grid',
              placeItems: 'center',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <Plus size={19} />
          </button>

          <button
            type="button"
            onClick={handleShareSummary}
            aria-label="Share plan summary"
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              border: '1px solid var(--line)',
              background: 'var(--surface)',
              color: 'var(--ink-900)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <ArrowUpRight size={18} />
          </button>
        </div>
      </header>

      {shareToast && (
        <div
          role="status"
          style={{
            marginBottom: 14,
            padding: '10px 14px',
            borderRadius: 14,
            background: '#0B0B0F',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          ✓ Plan summary ready! {goals.length} goals and {budgets.length} budgets
          tracked.
        </div>
      )}

      {/* Goals Section */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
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
          Goals
        </h2>
        <button
          type="button"
          onClick={() => setShowAllGoals((v) => !v)}
          style={{
            border: 0,
            background: 'none',
            color: 'var(--ink-500)',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          {showAllGoals ? 'Show Top' : `View All (${goals.length})`}
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          marginBottom: 26,
        }}
      >
        {displayedGoals.map((goal) => {
          const actualPct = Math.min(
            100,
            Math.round((goal.saved / goal.target) * 100)
          );
          const remaining = Math.max(0, goal.target - goal.saved);
          const paceDiff = Math.max(0, goal.expectedPacePct - actualPct);

          const footerBg =
            goal.status === 'completed'
              ? '#7C4DFF'
              : goal.status === 'on_track'
              ? '#2FB36D'
              : '#F0795A';

          const footerMessage =
            goal.status === 'completed'
              ? 'Goal reached! Ready for your next milestone.'
              : goal.status === 'on_track'
              ? "You're right on schedule to hit your target."
              : `You're ${Math.max(paceDiff, 30)}% behind schedule and off target.`;

          return (
            <div
              key={goal.id}
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                borderRadius: 24,
                overflow: 'hidden',
                boxShadow: 'var(--shadow-sm)',
                position: 'relative',
              }}
            >
              <div style={{ padding: '18px 18px 16px' }}>
                {/* Card Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 18,
                  }}
                >
                  <IconBadge icon={goal.icon} color={goal.color} size={46} />
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 16,
                        fontWeight: 600,
                        color: 'var(--ink-900)',
                      }}
                    >
                      {goal.title}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--ink-500)',
                        marginTop: 2,
                      }}
                    >
                      Target: {formatTargetDate(goal.deadline)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenuGoalId(
                        openMenuGoalId === goal.id ? null : goal.id
                      )
                    }
                    aria-label={`Goal actions for ${goal.title}`}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      border: '1px solid var(--line)',
                      background: 'var(--bg)',
                      color: 'var(--ink-700)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <MoreVertical size={16} />
                  </button>
                </div>

                {/* Kebab Action Popover */}
                {openMenuGoalId === goal.id && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 18,
                      top: 60,
                      background: 'var(--surface)',
                      border: '1px solid var(--line)',
                      borderRadius: 16,
                      padding: 6,
                      boxShadow: 'var(--shadow-lg)',
                      zIndex: 20,
                      minWidth: 168,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onContributeGoal(goal.id, 250);
                        setOpenMenuGoalId(null);
                      }}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        border: 0,
                        borderRadius: 10,
                        background: 'transparent',
                        textAlign: 'left',
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--primary-600)',
                      }}
                    >
                      + Add $250 funds
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuGoalId(null);
                        onOpenAiInsights();
                      }}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        border: 0,
                        borderRadius: 10,
                        background: 'transparent',
                        textAlign: 'left',
                        fontSize: 13,
                        color: 'var(--ink-700)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Sparkles size={14} color="#7C4DFF" /> AI Pace Plan
                    </button>
                    {goals.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteGoal(goal.id);
                          setOpenMenuGoalId(null);
                        }}
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          border: 0,
                          borderRadius: 10,
                          background: 'transparent',
                          textAlign: 'left',
                          fontSize: 13,
                          color: 'var(--danger)',
                        }}
                      >
                        Delete goal
                      </button>
                    )}
                  </div>
                )}

                {/* Saved Amount + Out of Target */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 8,
                    marginBottom: 16,
                  }}
                >
                  <span style={{ fontSize: 26, color: 'var(--ink-900)' }}>
                    <MoneyDisplay amount={goal.saved} currency={profile.currency} />
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--ink-500)' }}>
                    Out of {formatCurrency(goal.target, profile.currency)}
                  </span>
                </div>

                {/* Progress Bar with Hatched Expected-Pace Zone + Thumb Marker */}
                <div
                  style={{
                    position: 'relative',
                    height: 10,
                    borderRadius: 999,
                    background: 'var(--bg)',
                    marginBottom: 10,
                  }}
                >
                  {goal.expectedPacePct > actualPct && (
                    <div
                      className="goal-pace-hatch"
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${Math.min(100, goal.expectedPacePct)}%`,
                        borderRadius: 999,
                      }}
                    />
                  )}

                  <div
                    style={{
                      position: 'relative',
                      width: `${actualPct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: footerBg,
                      transition: 'width 0.5s ease-out',
                    }}
                  />

                  {/* Circular Thumb */}
                  <span
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: `${actualPct}%`,
                      transform: 'translate(-50%, -50%)',
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      background: footerBg,
                      border: '3px solid var(--surface)',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
                    }}
                  />
                </div>

                {/* Labels under bar */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                  }}
                >
                  <span style={{ color: 'var(--ink-500)' }}>Your Progress</span>
                  <strong style={{ color: 'var(--ink-900)' }}>
                    {formatCurrency(remaining, profile.currency, {
                      maximumFractionDigits: 0,
                    })}{' '}
                    Left
                  </strong>
                </div>
              </div>

              {/* Attached Coral / Green / Purple Alert Footer */}
              <div
                style={{
                  background: footerBg,
                  color: '#FFFFFF',
                  padding: '11px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                <Info size={15} />
                <span>{footerMessage}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Budgets Section */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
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
          Budgets
        </h2>
        <button
          type="button"
          onClick={() => setShowCreateSheet('budget')}
          style={{
            border: 0,
            background: 'none',
            color: 'var(--primary-600)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          + New Budget
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {budgets.map((b) => {
          const pct = (b.spent / b.limit) * 100;
          return (
            <div
              key={b.id}
              className="card"
              style={{
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <IconBadge icon={b.icon} color={b.color} size={48} />

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    color: 'var(--ink-900)',
                    marginBottom: 4,
                  }}
                >
                  {b.title}
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-500)' }}>
                  <strong
                    style={{
                      color: 'var(--ink-900)',
                      fontWeight: 700,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatCurrency(b.spent, profile.currency, {
                      maximumFractionDigits: 0,
                    })}
                  </strong>{' '}
                  of{' '}
                  {formatCurrency(b.limit, profile.currency, {
                    maximumFractionDigits: 0,
                  })}
                </div>
              </div>

              <ProgressRing percent={pct} color={b.color} />
            </div>
          );
        })}
      </div>

      {/* Create Goal / Budget Bottom Sheet */}
      {showCreateSheet && (
        <div
          className="sheet-backdrop"
          onClick={() => setShowCreateSheet(null)}
        >
          <div
            className="bottom-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Create Plan Item"
          >
            <div className="sheet-handle" />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                padding: 4,
                borderRadius: 999,
                background: 'var(--bg)',
                marginBottom: 18,
              }}
            >
              {(['goal', 'budget'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setShowCreateSheet(tab)}
                  style={{
                    height: 38,
                    borderRadius: 999,
                    border: 0,
                    background:
                      showCreateSheet === tab ? 'var(--surface)' : 'transparent',
                    fontWeight: 600,
                    fontSize: 13,
                    color:
                      showCreateSheet === tab
                        ? 'var(--ink-900)'
                        : 'var(--ink-500)',
                  }}
                >
                  {tab === 'goal' ? 'New Goal' : 'New Budget'}
                </button>
              ))}
            </div>

            <form onSubmit={handleCreateSubmit}>
              <div style={{ marginBottom: 14 }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: 12,
                    color: 'var(--ink-500)',
                    marginBottom: 6,
                  }}
                >
                  Title
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={
                    showCreateSheet === 'goal'
                      ? 'e.g. Tokyo Autumn Trip'
                      : 'e.g. Dining Out Limit'
                  }
                  required
                  style={{
                    width: '100%',
                    height: 48,
                    padding: '0 14px',
                    borderRadius: 14,
                    border: '1.5px solid var(--line)',
                    background: 'var(--bg)',
                    fontSize: 16,
                    color: 'var(--ink-900)',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12,
                      color: 'var(--ink-500)',
                      marginBottom: 6,
                    }}
                  >
                    {showCreateSheet === 'goal' ? 'Saved so far' : 'Current amount'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={newSavedOrSpent}
                    onChange={(e) => setNewSavedOrSpent(e.target.value)}
                    placeholder="500"
                    style={{
                      width: '100%',
                      height: 48,
                      padding: '0 14px',
                      borderRadius: 14,
                      border: '1.5px solid var(--line)',
                      background: 'var(--bg)',
                      fontSize: 16,
                      color: 'var(--ink-900)',
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12,
                      color: 'var(--ink-500)',
                      marginBottom: 6,
                    }}
                  >
                    Target / Limit
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="0.01"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    placeholder="2500"
                    required
                    style={{
                      width: '100%',
                      height: 48,
                      padding: '0 14px',
                      borderRadius: 14,
                      border: '1.5px solid var(--line)',
                      background: 'var(--bg)',
                      fontSize: 16,
                      color: 'var(--ink-900)',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: 12,
                    color: 'var(--ink-500)',
                    marginBottom: 8,
                  }}
                >
                  Color & Icon
                </label>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  {[
                    { c: '#7C4DFF', i: 'graduation-cap' },
                    { c: '#F0795A', i: 'home' },
                    { c: '#4A9AF0', i: 'palmtree' },
                    { c: '#2FB36D', i: 'heart-pulse' },
                  ].map((opt) => (
                    <button
                      key={opt.c}
                      type="button"
                      onClick={() => {
                        setNewColor(opt.c);
                        setNewIcon(opt.i);
                      }}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        border:
                          newColor === opt.c
                            ? '3px solid var(--ink-900)'
                            : '2px solid transparent',
                        background: opt.c,
                      }}
                      aria-label={`Select color ${opt.c}`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                style={{
                  width: '100%',
                  height: 52,
                  borderRadius: 999,
                  border: 0,
                  background: 'var(--gradient-fab)',
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontWeight: 600,
                }}
              >
                Save {showCreateSheet === 'goal' ? 'Goal' : 'Budget'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
