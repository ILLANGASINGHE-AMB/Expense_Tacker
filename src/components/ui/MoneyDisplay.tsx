import React from 'react';
import { splitMoneyParts } from '../../lib/format';

interface MoneyDisplayProps {
  amount: number;
  currency?: string;
  signed?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const MoneyDisplay: React.FC<MoneyDisplayProps> = ({
  amount,
  currency = 'USD',
  signed = false,
  className = '',
  style,
}) => {
  const { sign, symbol, whole, cents } = splitMoneyParts(amount, currency);
  const prefix = signed ? sign : amount < 0 ? '−' : '';

  return (
    <span className={`money ${className}`} style={style}>
      {prefix}
      {symbol}
      {whole}
      <span className="cents">.{cents}</span>
    </span>
  );
};
