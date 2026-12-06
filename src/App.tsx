import React, { useEffect, useMemo, useState } from 'react';
import type {
  Account,
  AppTab,
  Budget,
  Category,
  Goal,
  Transaction,
  UserProfile,
} from './types/finance';
import {
  AVAILABLE_MONTHS,
  DEMO_ACCOUNTS,
  DEMO_BUDGETS,
  DEMO_CATEGORIES,
  DEMO_GOALS,
  DEMO_PROFILE,
  DEMO_TRANSACTIONS,
} from './lib/demoData';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { LoginScreen } from './components/auth/LoginScreen';
import { HomeScreen } from './components/screens/HomeScreen';
import { ReportScreen } from './components/screens/ReportScreen';
import { PlanScreen } from './components/screens/PlanScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { AddTransactionSheet } from './components/modals/AddTransactionSheet';
import { AiInsightsSheet } from './components/modals/AiInsightsSheet';
import {
  DesktopSidebar,
  MobileBottomNav,
} from './components/layout/NavigationShell';

const STORAGE_KEY = 'pocketflow_state_v1';

export const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('pocketflow_authed') === 'true';
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw).profile ?? DEMO_PROFILE;
      } catch {
        return DEMO_PROFILE;
      }
    }
    return DEMO_PROFILE;
  });

  const [accounts, setAccounts] = useState<Account[]>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw).accounts ?? DEMO_ACCOUNTS;
      } catch {
        return DEMO_ACCOUNTS;
      }
    }
    return DEMO_ACCOUNTS;
  });

  const [categories] = useState<Category[]>(DEMO_CATEGORIES);

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw).transactions ?? DEMO_TRANSACTIONS;
      } catch {
        return DEMO_TRANSACTIONS;
      }
    }
    return DEMO_TRANSACTIONS;
  });

  const [goals, setGoals] = useState<Goal[]>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw).goals ?? DEMO_GOALS;
      } catch {
        return DEMO_GOALS;
      }
    }
    return DEMO_GOALS;
  });

  const [budgets, setBudgets] = useState<Budget[]>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw).budgets ?? DEMO_BUDGETS;
      } catch {
        return DEMO_BUDGETS;
      }
    }
    return DEMO_BUDGETS;
  });

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [reportInitialSegment, setReportInitialSegment] = useState<
    'expense' | 'income'
  >('expense');
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-11');
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [showAiSheet, setShowAiSheet] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if ('vibrate' in navigator) {
      navigator.vibrate?.(10);
    }
    window.setTimeout(() => setToastMsg(null), 2600);
  };

  // Apply light / dark / system theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'system') {
      const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');
      root.setAttribute('data-theme', darkMedia.matches ? 'dark' : 'light');
    } else {
      root.setAttribute('data-theme', profile.theme);
    }
  }, [profile.theme]);

  // Persist locally
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ profile, accounts, transactions, goals, budgets })
    );
  }, [profile, accounts, transactions, goals, budgets]);

  // Sync Supabase Auth session if configured
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setIsAuthenticated(true);
        setProfile((prev) => ({
          ...prev,
          id: data.session!.user.id,
          email: data.session!.user.email ?? prev.email,
        }));
      }
    });
  }, []);

  const dynamicMonths = useMemo(() => {
    const set = new Set<string>(AVAILABLE_MONTHS);
    for (const t of transactions) {
      set.add(t.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + a.balance, 0),
    [accounts]
  );

  const handleAddTransaction = async (
    txInput: Omit<Transaction, 'id' | 'balanceAfter'>
  ) => {
    let updatedBalanceAfter = 0;

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === txInput.accountId) {
          const delta =
            txInput.type === 'income' ? txInput.amount : -txInput.amount;
          updatedBalanceAfter = Number((acc.balance + delta).toFixed(2));
          return { ...acc, balance: updatedBalanceAfter };
        }
        if (
          txInput.type === 'transfer' &&
          txInput.transferToAccountId === acc.id
        ) {
          return {
            ...acc,
            balance: Number((acc.balance + txInput.amount).toFixed(2)),
          };
        }
        return acc;
      })
    );

    const newTx: Transaction = {
      ...txInput,
      id: `tx-${Date.now()}`,
      balanceAfter: updatedBalanceAfter,
    };

    setTransactions((prev) => [newTx, ...prev]);
    setSelectedMonth(txInput.date.slice(0, 7));
    showToast(`✓ Saved ${txInput.title}`);

    if (supabase && isSupabaseConfigured) {
      await supabase
        .from('transactions')
        .insert({
          user_id: profile.id,
          account_id: txInput.accountId,
          category_id: txInput.categoryId,
          type: txInput.type,
          title: txInput.title,
          amount: txInput.amount,
          currency: profile.currency,
          occurred_on: txInput.date,
          tags: txInput.tags,
        })
        .then(() => null, () => null);
    }
  };

  const handleTogglePin = (txId: string) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === txId ? { ...t, isPinned: !t.isPinned } : t))
    );
  };

  const handleDeleteTransaction = (txId: string) => {
    const target = transactions.find((t) => t.id === txId);
    if (!target) return;

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === target.accountId) {
          const revert =
            target.type === 'income' ? -target.amount : target.amount;
          return { ...acc, balance: Number((acc.balance + revert).toFixed(2)) };
        }
        return acc;
      })
    );
    setTransactions((prev) => prev.filter((t) => t.id !== txId));
    showToast('Transaction removed');
  };

  const handleContributeGoal = (goalId: string, amount: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const nextSaved = Math.min(g.target, g.saved + amount);
        const pct = (nextSaved / g.target) * 100;
        const nextStatus =
          nextSaved >= g.target
            ? 'completed'
            : g.expectedPacePct - pct >= 20
            ? 'off_target'
            : 'on_track';
        return { ...g, saved: nextSaved, status: nextStatus };
      })
    );
    showToast(`+$${amount} added to goal!`);
  };

  const handleDeleteGoal = (goalId: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
    showToast('Goal deleted');
  };

  if (!isAuthenticated) {
    const savedName = localStorage.getItem('pocketflow_saved_name') ?? undefined;
    return (
      <LoginScreen
        returningUserName={profile.biometricEnabled ? savedName : undefined}
        onAuthenticated={({ email, fullName }) => {
          setProfile((prev) => ({ ...prev, email, fullName }));
          localStorage.setItem('pocketflow_authed', 'true');
          setIsAuthenticated(true);
        }}
      />
    );
  }

  return (
    <div className="app-viewport">
      <div className="app-shell">
        <DesktopSidebar
          activeTab={activeTab}
          isAddOpen={showAddSheet}
          onSelectTab={setActiveTab}
          onToggleAdd={() => setShowAddSheet(true)}
          onOpenAi={() => setShowAiSheet(true)}
        />

        <main style={{ flex: 1, minWidth: 0 }}>
          {activeTab === 'home' && (
            <HomeScreen
              profile={profile}
              accounts={accounts}
              categories={categories}
              transactions={transactions}
              selectedMonth={selectedMonth}
              availableMonths={dynamicMonths}
              onSelectMonth={setSelectedMonth}
              onNavigateReport={(seg) => {
                setReportInitialSegment(seg);
                setActiveTab('report');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAiInsights={() => setShowAiSheet(true)}
              onOpenAddTransaction={() => setShowAddSheet(true)}
              onTogglePin={handleTogglePin}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {activeTab === 'report' && (
            <ReportScreen
              profile={profile}
              categories={categories}
              transactions={transactions}
              selectedMonth={selectedMonth}
              availableMonths={dynamicMonths}
              initialSegment={reportInitialSegment}
              onSelectMonth={setSelectedMonth}
              onBack={() => setActiveTab('home')}
            />
          )}

          {activeTab === 'plan' && (
            <PlanScreen
              profile={profile}
              goals={goals}
              budgets={budgets}
              onBack={() => setActiveTab('home')}
              onContributeGoal={handleContributeGoal}
              onDeleteGoal={handleDeleteGoal}
              onAddGoal={(g) => {
                setGoals((prev) => [{ ...g, id: `goal-${Date.now()}` }, ...prev]);
                showToast(`✓ Goal "${g.title}" created`);
              }}
              onAddBudget={(b) => {
                setBudgets((prev) => [
                  { ...b, id: `bud-${Date.now()}` },
                  ...prev,
                ]);
                showToast(`✓ Budget "${b.title}" created`);
              }}
              onOpenAiInsights={() => setShowAiSheet(true)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsScreen
              profile={profile}
              accounts={accounts}
              transactions={transactions}
              onUpdateProfile={(patch) =>
                setProfile((prev) => ({ ...prev, ...patch }))
              }
              onOpenAiInsights={() => setShowAiSheet(true)}
              onLogout={async () => {
                if (supabase && isSupabaseConfigured) {
                  await supabase.auth.signOut().catch(() => null);
                }
                localStorage.setItem('pocketflow_authed', 'false');
                setIsAuthenticated(false);
              }}
            />
          )}
        </main>

        <MobileBottomNav
          activeTab={activeTab}
          isAddOpen={showAddSheet}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleAdd={() => setShowAddSheet((s) => !s)}
          onOpenAi={() => setShowAiSheet(true)}
        />
      </div>

      {/* Add Transaction Sheet */}
      <AddTransactionSheet
        open={showAddSheet}
        accounts={accounts}
        categories={categories}
        currency={profile.currency}
        defaultMonth={selectedMonth}
        onClose={() => setShowAddSheet(false)}
        onSave={handleAddTransaction}
      />

      {/* Google Gemini AI Predictions Sheet */}
      <AiInsightsSheet
        open={showAiSheet}
        month={selectedMonth}
        currency={profile.currency}
        balance={totalBalance}
        transactions={transactions}
        categories={categories}
        goals={goals}
        budgets={budgets}
        onClose={() => setShowAiSheet(false)}
      />

      {/* Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 98,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 70,
            padding: '10px 18px',
            borderRadius: 999,
            background: '#0B0B0F',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
            animation: 'slideUp 0.2s ease-out',
          }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};
