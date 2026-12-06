import React, { useState } from 'react';
import { Calendar, Paperclip, Tag, X } from 'lucide-react';
import type {
  Account,
  Category,
  Transaction,
  TransactionType,
} from '../../types/finance';
import { IconBadge } from '../ui/IconBadge';

interface AddTransactionSheetProps {
  open: boolean;
  accounts: Account[];
  categories: Category[];
  currency: string;
  defaultMonth: string;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id' | 'balanceAfter'>) => void;
}

export const AddTransactionSheet: React.FC<AddTransactionSheetProps> = ({
  open,
  accounts,
  categories,
  currency,
  defaultMonth,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? 'acc-vault');
  const [transferToId, setTransferToId] = useState(
    accounts[1]?.id ?? accounts[0]?.id ?? ''
  );
  const [date, setDate] = useState(`${defaultMonth}-25`);
  const [tagsText, setTagsText] = useState('');
  const [receiptAttached, setReceiptAttached] = useState(false);

  const matchingCategories = categories.filter((c) =>
    type === 'income' ? c.kind === 'income' : c.kind === 'expense'
  );
  const [categoryId, setCategoryId] = useState(
    matchingCategories[0]?.id ?? 'cat-groceries'
  );

  if (!open) return null;

  const activeCategoryValid = matchingCategories.some((c) => c.id === categoryId)
    ? categoryId
    : matchingCategories[0]?.id ?? 'cat-groceries';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (isNaN(numeric) || numeric <= 0) return;

    const chosenCat = categories.find((c) => c.id === activeCategoryValid);
    const resolvedTitle =
      title.trim() ||
      (type === 'transfer'
        ? 'Account Transfer'
        : chosenCat?.name ?? 'Transaction');

    const parsedTags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (receiptAttached && !parsedTags.includes('Receipt')) {
      parsedTags.push('Receipt');
    }

    onSave({
      title: resolvedTitle,
      amount: Number(numeric.toFixed(2)),
      type,
      currency,
      categoryId: activeCategoryValid,
      accountId,
      transferToAccountId: type === 'transfer' ? transferToId : undefined,
      date,
      tags: parsedTags,
    });

    setAmount('');
    setTitle('');
    setTagsText('');
    setReceiptAttached(false);
    onClose();
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="bottom-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-tx-heading"
      >
        <div className="sheet-handle" />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <h2
            id="add-tx-heading"
            style={{ margin: 0, fontSize: 18, fontWeight: 700 }}
          >
            Add Transaction
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: 0,
              background: 'var(--bg)',
              color: 'var(--ink-500)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Segmented: Expense | Income | Transfer */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            padding: 4,
            borderRadius: 999,
            background: 'var(--bg)',
            marginBottom: 18,
          }}
        >
          {(['expense', 'income', 'transfer'] as TransactionType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              style={{
                height: 40,
                borderRadius: 999,
                border: 0,
                textTransform: 'capitalize',
                fontSize: 13,
                fontWeight: 600,
                background: type === t ? 'var(--surface)' : 'transparent',
                boxShadow: type === t ? 'var(--shadow-sm)' : 'none',
                color: type === t ? 'var(--ink-900)' : 'var(--ink-500)',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          {/* Large Amount Input */}
          <div
            style={{
              textAlign: 'center',
              padding: '10px 0 18px',
            }}
          >
            <label
              htmlFor="tx-amount"
              style={{
                display: 'block',
                fontSize: 12,
                color: 'var(--ink-500)',
                marginBottom: 4,
              }}
            >
              Amount ({currency})
            </label>
            <input
              id="tx-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              autoFocus
              style={{
                width: '100%',
                border: 0,
                outline: 'none',
                background: 'transparent',
                textAlign: 'center',
                fontSize: 38,
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                color:
                  type === 'income'
                    ? 'var(--income)'
                    : type === 'expense'
                    ? 'var(--expense)'
                    : 'var(--primary-600)',
              }}
            />
          </div>

          {/* Title */}
          <div style={{ marginBottom: 14 }}>
            <label
              htmlFor="tx-title"
              style={{
                display: 'block',
                fontSize: 12,
                color: 'var(--ink-500)',
                marginBottom: 6,
              }}
            >
              Merchant or Title
            </label>
            <input
              id="tx-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'income'
                  ? 'e.g. Design Consulting'
                  : 'e.g. Trader Joe’s Groceries'
              }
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

          {/* Category Horizontal Chip Grid */}
          {type !== 'transfer' && (
            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--ink-500)',
                  marginBottom: 8,
                }}
              >
                Category
              </div>
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  overflowX: 'auto',
                  paddingBottom: 4,
                }}
              >
                {matchingCategories.map((cat) => {
                  const selected = cat.id === activeCategoryValid;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 12px 6px 8px',
                        borderRadius: 999,
                        border: selected
                          ? `1.5px solid ${cat.color}`
                          : '1.5px solid var(--line)',
                        background: selected ? `${cat.color}18` : 'var(--surface)',
                        color: 'var(--ink-900)',
                        fontSize: 13,
                        fontWeight: selected ? 600 : 500,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      <IconBadge
                        icon={cat.icon}
                        color={cat.color}
                        size={26}
                        iconSize={14}
                      />
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Account & Date Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div>
              <label
                htmlFor="tx-account"
                style={{
                  display: 'block',
                  fontSize: 12,
                  color: 'var(--ink-500)',
                  marginBottom: 6,
                }}
              >
                {type === 'transfer' ? 'From Account' : 'Wallet / Card'}
              </label>
              <select
                id="tx-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                style={{
                  width: '100%',
                  height: 46,
                  padding: '0 12px',
                  borderRadius: 14,
                  border: '1.5px solid var(--line)',
                  background: 'var(--bg)',
                  fontSize: 14,
                  color: 'var(--ink-900)',
                }}
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-date"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  color: 'var(--ink-500)',
                  marginBottom: 6,
                }}
              >
                <Calendar size={12} /> Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{
                  width: '100%',
                  height: 46,
                  padding: '0 12px',
                  borderRadius: 14,
                  border: '1.5px solid var(--line)',
                  background: 'var(--bg)',
                  fontSize: 14,
                  color: 'var(--ink-900)',
                }}
              />
            </div>
          </div>

          {type === 'transfer' && (
            <div style={{ marginBottom: 14 }}>
              <label
                htmlFor="tx-to-account"
                style={{
                  display: 'block',
                  fontSize: 12,
                  color: 'var(--ink-500)',
                  marginBottom: 6,
                }}
              >
                To Account
              </label>
              <select
                id="tx-to-account"
                value={transferToId}
                onChange={(e) => setTransferToId(e.target.value)}
                style={{
                  width: '100%',
                  height: 46,
                  padding: '0 12px',
                  borderRadius: 14,
                  border: '1.5px solid var(--line)',
                  background: 'var(--bg)',
                  fontSize: 14,
                  color: 'var(--ink-900)',
                }}
              >
                {accounts
                  .filter((a) => a.id !== accountId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {/* Tags + Attach Receipt */}
          <div
            style={{
              display: 'flex',
              gap: 10,
              alignItems: 'center',
              marginBottom: 20,
            }}
          >
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                height: 46,
                padding: '0 12px',
                borderRadius: 14,
                border: '1.5px solid var(--line)',
                background: 'var(--bg)',
              }}
            >
              <Tag size={15} color="var(--ink-500)" />
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Tags (comma separated)"
                style={{
                  flex: 1,
                  border: 0,
                  outline: 'none',
                  background: 'transparent',
                  fontSize: 14,
                  color: 'var(--ink-900)',
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setReceiptAttached((r) => !r)}
              aria-pressed={receiptAttached}
              title="Attach receipt"
              style={{
                height: 46,
                padding: '0 12px',
                borderRadius: 14,
                border: '1.5px solid var(--line)',
                background: receiptAttached
                  ? 'var(--primary-100)'
                  : 'var(--surface)',
                color: receiptAttached
                  ? 'var(--primary-600)'
                  : 'var(--ink-500)',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Paperclip size={15} />
              {receiptAttached ? 'Attached' : 'Receipt'}
            </button>
          </div>

          <button
            type="submit"
            style={{
              width: '100%',
              height: 54,
              borderRadius: 999,
              border: 0,
              background: 'var(--gradient-fab)',
              color: '#FFFFFF',
              fontSize: 16,
              fontWeight: 600,
              boxShadow: 'var(--shadow-fab)',
            }}
          >
            Save Transaction
          </button>
        </form>
      </div>
    </div>
  );
};
