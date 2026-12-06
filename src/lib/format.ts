const CURRENCY_LOCALES: Record<string, string> = {
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  INR: 'en-IN',
};

export function splitMoneyParts(amount: number, currency = 'USD'): {
  sign: string;
  symbol: string;
  whole: string;
  cents: string;
} {
  const abs = Math.abs(amount);
  const locale = CURRENCY_LOCALES[currency] ?? 'en-US';
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const parts = formatter.formatToParts(abs);
  let symbol = '$';
  let whole = '';
  let cents = '00';

  for (const p of parts) {
    if (p.type === 'currency') symbol = p.value;
    else if (p.type === 'integer' || p.type === 'group') whole += p.value;
    else if (p.type === 'fraction') cents = p.value;
  }

  return {
    sign: amount < 0 ? '−' : amount > 0 ? '+' : '',
    symbol,
    whole: whole || '0',
    cents,
  };
}

export function formatCurrency(
  amount: number,
  currency = 'USD',
  options?: { signed?: boolean; maximumFractionDigits?: number }
): string {
  const abs = Math.abs(amount);
  const locale = CURRENCY_LOCALES[currency] ?? 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: options?.maximumFractionDigits === 0 ? 0 : 2,
    maximumFractionDigits: options?.maximumFractionDigits ?? 2,
  }).format(abs);

  if (options?.signed) {
    if (amount < 0) return `−${formatted}`;
    if (amount > 0) return `+${formatted}`;
  } else if (amount < 0) {
    return `−${formatted}`;
  }
  return formatted;
}

export function formatLongDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, 1);
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatTargetDate(isoDate: string): string {
  const [y, m] = isoDate.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, 1);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}
