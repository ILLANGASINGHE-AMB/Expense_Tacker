import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  Fingerprint,
  Globe,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  Wallet,
} from 'lucide-react';
import type {
  Account,
  ThemePreference,
  Transaction,
  UserProfile,
} from '../../types/finance';
import { formatCurrency } from '../../lib/format';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { IconBadge } from '../ui/IconBadge';

interface SettingsScreenProps {
  profile: UserProfile;
  accounts: Account[];
  transactions: Transaction[];
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onOpenAiInsights: () => void;
  onLogout: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  profile,
  accounts,
  transactions,
  onUpdateProfile,
  onOpenAiInsights,
  onLogout,
}) => {
  const [seedStatus, setSeedStatus] = useState<string | null>(null);

  const handleExportCsv = () => {
    const header = 'Date,Title,Type,Amount,Currency,Tags\n';
    const rows = transactions
      .map(
        (t) =>
          `${t.date},"${t.title.replace(/"/g, '""')}",${t.type},${t.amount},${
            profile.currency
          },"${t.tags.join('; ')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pocketflow-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSeedSupabase = async () => {
    if (!supabase || !isSupabaseConfigured) {
      setSeedStatus(
        'Demo data is active locally. Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env to sync with Supabase.'
      );
      return;
    }
    const { error } = await supabase.rpc('seed_demo_data_for_current_user');
    setSeedStatus(
      error
        ? `Supabase RPC note: ${error.message}`
        : '✓ Demo accounts, categories, goals & budgets seeded to Supabase!'
    );
  };

  const initials = profile.fullName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className="inner-screen"
      style={{
        padding: 'calc(18px + env(safe-area-inset-top, 0px)) 20px 28px',
      }}
    >
      <h1
        style={{
          margin: '0 0 18px',
          fontSize: 22,
          fontWeight: 700,
          color: 'var(--ink-900)',
        }}
      >
        Settings
      </h1>

      {/* Profile Card */}
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: 'var(--gradient-fab)',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: 18,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: 'var(--ink-900)',
              marginBottom: 2,
            }}
          >
            {profile.fullName}
          </div>
          <div
            style={{
              fontSize: 13,
              color: 'var(--ink-500)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {profile.email}
          </div>
        </div>
        <span
          style={{
            padding: '5px 10px',
            borderRadius: 999,
            background: 'var(--primary-100)',
            color: 'var(--primary-600)',
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          PRO AI
        </span>
      </div>

      {/* Accounts & Wallets */}
      <h2
        style={{
          margin: '0 0 10px',
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--ink-500)',
        }}
      >
        Accounts & Wallets
      </h2>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          marginBottom: 22,
        }}
      >
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="card"
            style={{
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <IconBadge icon={acc.icon} color={acc.color} size={42} iconSize={19} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{acc.name}</div>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--ink-500)',
                  textTransform: 'capitalize',
                }}
              >
                {acc.type.replace('_', ' ')}
              </div>
            </div>
            <strong style={{ fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>
              {formatCurrency(acc.balance, profile.currency)}
            </strong>
          </div>
        ))}
      </div>

      {/* Preferences */}
      <h2
        style={{
          margin: '0 0 10px',
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--ink-500)',
        }}
      >
        Preferences & Integrations
      </h2>

      <div
        className="card"
        style={{
          padding: 6,
          display: 'flex',
          flexDirection: 'column',
          marginBottom: 20,
        }}
      >
        {/* Theme */}
        <div
          style={{
            padding: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--line)',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            {profile.theme === 'dark' ? (
              <Moon size={18} color="#8B5CF6" />
            ) : (
              <Sun size={18} color="#F08A2B" />
            )}
            Appearance
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['light', 'dark', 'system'] as ThemePreference[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onUpdateProfile({ theme: t })}
                style={{
                  padding: '6px 10px',
                  borderRadius: 999,
                  border: 0,
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'capitalize',
                  background:
                    profile.theme === t ? 'var(--primary-600)' : 'var(--bg)',
                  color: profile.theme === t ? '#FFFFFF' : 'var(--ink-500)',
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Currency */}
        <div
          style={{
            padding: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--line)',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            <Globe size={18} color="#4A9AF0" /> Currency
          </span>
          <select
            aria-label="Currency"
            value={profile.currency}
            onChange={(e) =>
              onUpdateProfile({
                currency: e.target.value as UserProfile['currency'],
              })
            }
            style={{
              height: 34,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--line)',
              background: 'var(--bg)',
              color: 'var(--ink-900)',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="INR">INR (₹)</option>
          </select>
        </div>

        {/* Biometric */}
        <div
          style={{
            padding: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--line)',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            <Fingerprint size={18} color="#7C4DFF" /> Biometric Quick Unlock
          </span>
          <input
            type="checkbox"
            checked={profile.biometricEnabled}
            onChange={(e) =>
              onUpdateProfile({ biometricEnabled: e.target.checked })
            }
            aria-label="Enable biometric unlock"
            style={{ width: 18, height: 18, accentColor: 'var(--primary-600)' }}
          />
        </div>

        {/* Gemini AI */}
        <button
          type="button"
          onClick={onOpenAiInsights}
          style={{
            padding: '13px 12px',
            border: 0,
            background: 'transparent',
            color: 'var(--ink-900)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--line)',
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={18} color="#8B5CF6" /> Google Gemini AI Predictions
          </span>
          <span style={{ fontSize: 12, color: 'var(--primary-600)', fontWeight: 600 }}>
            Open ›
          </span>
        </button>

        {/* Supabase Status / Seed */}
        <button
          type="button"
          onClick={handleSeedSupabase}
          style={{
            padding: '13px 12px',
            border: 0,
            background: 'transparent',
            color: 'var(--ink-900)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--line)',
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Database size={18} color="#2FB36D" /> Supabase Cloud Sync
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              color: isSupabaseConfigured ? '#2FB36D' : 'var(--ink-500)',
              fontWeight: 600,
            }}
          >
            <CheckCircle2 size={14} />
            {isSupabaseConfigured ? 'Connected' : 'Local Mode'}
          </span>
        </button>

        {/* Export CSV */}
        <button
          type="button"
          onClick={handleExportCsv}
          style={{
            padding: '13px 12px',
            border: 0,
            background: 'transparent',
            color: 'var(--ink-900)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Download size={18} color="#F08A2B" /> Export Transactions (CSV)
          </span>
          <Wallet size={15} color="var(--ink-300)" />
        </button>
      </div>

      {seedStatus && (
        <div
          style={{
            marginBottom: 16,
            padding: '12px 14px',
            borderRadius: 14,
            background: 'var(--primary-50)',
            color: 'var(--ink-700)',
            fontSize: 12,
            lineHeight: '18px',
          }}
        >
          {seedStatus}
        </div>
      )}

      {/* Logout Button */}
      <button
        type="button"
        onClick={onLogout}
        style={{
          width: '100%',
          height: 50,
          borderRadius: 999,
          border: '1.5px solid rgba(229, 56, 79, 0.28)',
          background: 'rgba(229, 56, 79, 0.08)',
          color: 'var(--danger)',
          fontWeight: 600,
          fontSize: 14,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <LogOut size={17} /> Log out
      </button>
    </div>
  );
};
