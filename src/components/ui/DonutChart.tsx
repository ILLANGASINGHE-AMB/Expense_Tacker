import React, { useState } from 'react';
import { MoneyDisplay } from './MoneyDisplay';
import { formatCurrency } from '../../lib/format';

export interface ChartSlice {
  id: string;
  name: string;
  amount: number;
  percent: number;
  color: string;
  isStriped?: boolean;
}

interface DonutChartProps {
  slices: ChartSlice[];
  totalAmount: number;
  centerLabel: string;
  currency: string;
  mode: 'donut' | 'bar';
  onSelectCategory?: (categoryId: string | null) => void;
  selectedCategoryId?: string | null;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  slices,
  totalAmount,
  centerLabel,
  currency,
  mode,
  onSelectCategory,
  selectedCategoryId,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const activeId = hoveredId ?? selectedCategoryId ?? slices[0]?.id ?? null;
  const activeSlice = slices.find((s) => s.id === activeId) ?? null;

  if (mode === 'bar') {
    const maxVal = Math.max(...slices.map((s) => s.amount), 1);
    return (
      <div
        className="card"
        style={{
          padding: '22px 18px 18px',
          marginBottom: 20,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(slices.length, 1)}, minmax(48px, 1fr))`,
            gap: 12,
            height: 210,
            alignItems: 'end',
            paddingTop: 24,
          }}
        >
          {slices.map((slice) => {
            const heightPct = Math.max(10, Math.round((slice.amount / maxVal) * 100));
            const isSelected = activeId === slice.id;
            return (
              <button
                key={slice.id}
                type="button"
                onClick={() =>
                  onSelectCategory?.(selectedCategoryId === slice.id ? null : slice.id)
                }
                onMouseEnter={() => setHoveredId(slice.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: 0,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 8,
                }}
                aria-label={`${slice.name}: ${formatCurrency(slice.amount, currency)} (${slice.percent.toFixed(1)}%)`}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: isSelected ? 'var(--ink-900)' : 'var(--ink-500)',
                  }}
                >
                  {Math.round(slice.percent)}%
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 40,
                    height: `${heightPct}%`,
                    borderRadius: '14px 14px 8px 8px',
                    background: slice.color,
                    opacity: activeId && !isSelected ? 0.55 : 1,
                    transform: isSelected ? 'scaleY(1.03)' : 'none',
                    transformOrigin: 'bottom',
                    transition: 'all 0.25s ease',
                  }}
                />
                <span
                  style={{
                    fontSize: 11,
                    color: 'var(--ink-500)',
                    maxWidth: 64,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {slice.name.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const size = 286;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 104;
  const strokeWidth = 42;
  const gapDegrees = slices.length > 1 ? 11 : 0;

  let cursor = 8; // Matches mockup top-right purple start angle
  const computedArcs = slices.map((slice) => {
    const rawSpan = (slice.percent / 100) * 360;
    const span = Math.max(8, rawSpan - gapDegrees);
    const start = cursor + gapDegrees / 2;
    const end = start + span;
    const mid = (start + end) / 2;
    cursor += rawSpan;
    return { ...slice, start, end, mid };
  });

  const activeArc = computedArcs.find((a) => a.id === activeId) ?? computedArcs[0];
  const badgePos = activeArc
    ? polarToCartesian(cx, cy, radius + 16, activeArc.mid)
    : { x: cx, y: cy };

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        margin: '8px 0 18px',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${centerLabel} donut chart`}
        style={{ overflow: 'visible' }}
      >
        <defs>
          <pattern
            id="striped-other"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <rect width="7" height="7" fill="#ECECF1" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="#D2D2DC" strokeWidth="3" />
          </pattern>
        </defs>

        {slices.length === 0 ? (
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="var(--line)"
            strokeWidth={strokeWidth}
          />
        ) : (
          computedArcs.map((arc) => {
            const isSelected = arc.id === activeId;
            const d = describeArc(cx, cy, radius, arc.start, arc.end);
            return (
              <path
                key={arc.id}
                d={d}
                fill="none"
                stroke={arc.isStriped ? 'url(#striped-other)' : arc.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                onClick={() =>
                  onSelectCategory?.(selectedCategoryId === arc.id ? null : arc.id)
                }
                onMouseEnter={() => setHoveredId(arc.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  cursor: 'pointer',
                  transformOrigin: `${cx}px ${cy}px`,
                  transform: isSelected ? 'scale(1.035)' : 'scale(1)',
                  transition: 'transform 0.22s ease, opacity 0.22s ease',
                  opacity: selectedCategoryId && selectedCategoryId !== arc.id ? 0.52 : 1,
                }}
              />
            );
          })
        )}

        {/* Floating dark percentage pill on active slice (matches ExpenseTracker_UI.png) */}
        {activeArc && (
          <g
            transform={`translate(${badgePos.x}, ${badgePos.y})`}
            style={{ pointerEvents: 'none', transition: 'transform 0.25s ease' }}
          >
            <rect
              x="-24"
              y="-14"
              width="48"
              height="28"
              rx="14"
              fill="#0B0B0F"
              filter="drop-shadow(0 4px 10px rgba(0,0,0,0.22))"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="700"
            >
              {Math.round(activeArc.percent)}%
            </text>
          </g>
        )}
      </svg>

      {/* Center Readout */}
      <div
        style={{
          position: 'absolute',
          textAlign: 'center',
          maxWidth: 148,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontSize: 12,
            color: 'var(--ink-500)',
            marginBottom: 4,
            fontWeight: 500,
          }}
        >
          {selectedCategoryId && activeSlice ? activeSlice.name : centerLabel}
        </div>
        <div style={{ fontSize: 25, lineHeight: '30px', color: 'var(--ink-900)' }}>
          <MoneyDisplay
            amount={selectedCategoryId && activeSlice ? activeSlice.amount : totalAmount}
            currency={currency}
          />
        </div>
      </div>

      {/* Visually hidden accessible summary list */}
      <ul
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: 'hidden',
          clip: 'rect(0,0,0,0)',
          border: 0,
        }}
      >
        {slices.map((s) => (
          <li key={s.id}>
            {s.name}: {formatCurrency(s.amount, currency)} ({s.percent.toFixed(1)}%)
          </li>
        ))}
      </ul>
    </div>
  );
};
