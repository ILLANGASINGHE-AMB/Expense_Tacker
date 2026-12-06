import React from 'react';
import {
  BarChart2,
  Home,
  Layers,
  Plus,
  Settings,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { AppTab } from '../../types/finance';

interface NavigationShellProps {
  activeTab: AppTab;
  isAddOpen: boolean;
  onSelectTab: (tab: AppTab) => void;
  onToggleAdd: () => void;
  onOpenAi: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'report', label: 'Report', Icon: BarChart2 },
  { id: 'plan', label: 'Plan', Icon: Layers },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export const DesktopSidebar: React.FC<NavigationShellProps> = ({
  activeTab,
  onSelectTab,
  onToggleAdd,
  onOpenAi,
}) => {
  return (
    <aside className="desktop-sidebar" aria-label="Primary navigation">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '4px 10px 22px',
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: 'var(--gradient-fab)',
            display: 'grid',
            placeItems: 'center',
            color: '#FFFFFF',
          }}
        >
          <Wallet size={20} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>PocketFlow</div>
          <div style={{ fontSize: 11, color: 'var(--ink-500)' }}>
            Smart Finance
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleAdd}
        style={{
          height: 46,
          borderRadius: 999,
          border: 0,
          background: 'var(--gradient-fab)',
          color: '#FFFFFF',
          fontWeight: 600,
          fontSize: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          marginBottom: 14,
          boxShadow: 'var(--shadow-fab)',
        }}
      >
        <Plus size={18} /> Add Transaction
      </button>

      {NAV_ITEMS.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            style={{
              height: 46,
              padding: '0 14px',
              borderRadius: 14,
              border: 0,
              background: active ? 'var(--primary-50)' : 'transparent',
              color: active ? 'var(--primary-600)' : 'var(--ink-500)',
              fontWeight: active ? 600 : 500,
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              textAlign: 'left',
            }}
          >
            <Icon size={19} />
            {label}
          </button>
        );
      })}

      <div style={{ marginTop: 'auto' }}>
        <button
          type="button"
          onClick={onOpenAi}
          style={{
            width: '100%',
            padding: '14px',
            borderRadius: 18,
            border: 0,
            background: 'var(--insight-bg)',
            color: '#FFFFFF',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Sparkles size={18} color="#A78BFA" />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Gemini Forecast</div>
            <div style={{ fontSize: 11, opacity: 0.72 }}>View AI predictions</div>
          </div>
        </button>
      </div>
    </aside>
  );
};

export const MobileBottomNav: React.FC<NavigationShellProps> = ({
  activeTab,
  isAddOpen,
  onSelectTab,
  onToggleAdd,
}) => {
  return (
    <div className="bottom-nav-wrap">
      <div className="bottom-nav-fade" aria-hidden="true" />
      <nav className="bottom-nav" aria-label="Bottom navigation">
        {NAV_ITEMS.slice(0, 2).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`nav-item ${activeTab === id ? 'active' : ''}`}
            onClick={() => onSelectTab(id)}
            aria-current={activeTab === id ? 'page' : undefined}
          >
            <Icon
              size={22}
              strokeWidth={activeTab === id ? 2.4 : 1.9}
            />
            <span>{label}</span>
          </button>
        ))}

        {/* Center Floating Action Button (+) */}
        <div style={{ position: 'relative', height: '100%' }}>
          <button
            type="button"
            className={`fab-btn ${isAddOpen ? 'open' : ''}`}
            onClick={onToggleAdd}
            aria-label="Add transaction"
          >
            <Plus size={26} strokeWidth={2.5} />
          </button>
        </div>

        {NAV_ITEMS.slice(2).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`nav-item ${activeTab === id ? 'active' : ''}`}
            onClick={() => onSelectTab(id)}
            aria-current={activeTab === id ? 'page' : undefined}
          >
            <Icon
              size={22}
              strokeWidth={activeTab === id ? 2.4 : 1.9}
            />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
