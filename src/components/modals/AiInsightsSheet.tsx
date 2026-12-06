import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  AiPredictionResult,
  Budget,
  Category,
  Goal,
  Transaction,
} from '../../types/finance';
import { generateFinancialPredictions } from '../../lib/gemini';
import { formatCurrency } from '../../lib/format';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface AiInsightsSheetProps {
  open: boolean;
  month: string;
  currency: string;
  balance: number;
  transactions: Transaction[];
  categories: Category[];
  goals: Goal[];
  budgets: Budget[];
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Can I afford a $400 weekend trip?',
  'How do I catch up on House by the Sea?',
  'Where am I overspending this month?',
];

export const AiInsightsSheet: React.FC<AiInsightsSheetProps> = ({
  open,
  month,
  currency,
  balance,
  transactions,
  categories,
  goals,
  budgets,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<AiPredictionResult | null>(null);
  const [question, setQuestion] = useState('');

  const runForecast = async (customQuestion?: string) => {
    setLoading(true);
    const result = await generateFinancialPredictions({
      month,
      balance,
      transactions,
      categories,
      goals,
      budgets,
      userQuestion: customQuestion,
    });
    setPrediction(result);
    setLoading(false);

    // Persist generated Gemini insight to Supabase ai_predictions when signed in
    if (supabase && isSupabaseConfigured) {
      const { data: userRes } = await supabase.auth.getUser();
      if (userRes?.user) {
        await supabase
          .from('ai_predictions')
          .insert({
            user_id: userRes.user.id,
            period_month: `${month}-01`,
            headline: result.headline,
            summary: result.summary,
            predicted_month_spend: result.predictedMonthSpend,
            predicted_month_income: result.predictedMonthIncome,
            predicted_net_savings: result.predictedNetSavings,
            confidence_score: result.confidenceScore,
            recommendations: result.recommendations,
            category_forecasts: result.categoryForecasts,
          })
          .then(() => null, () => null);
      }
    }
  };

  useEffect(() => {
    if (open && !prediction) {
      void runForecast();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="bottom-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gemini-sheet-title"
      >
        <div className="sheet-handle" />

        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
              <Sparkles size={19} />
            </div>
            <div>
              <h2
                id="gemini-sheet-title"
                style={{ margin: 0, fontSize: 17, fontWeight: 700 }}
              >
                Gemini AI Predictions
              </h2>
              <span style={{ fontSize: 11, color: 'var(--ink-500)' }}>
                {prediction?.source === 'gemini-api'
                  ? 'Live Google Gemini 2.5 Flash'
                  : 'Gemini Forecast Engine · Ready for Vercel API'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => runForecast()}
              aria-label="Refresh AI forecast"
              disabled={loading}
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: '1px solid var(--line)',
                background: 'var(--surface)',
                color: 'var(--ink-700)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI insights"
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
        </div>

        {loading && !prediction ? (
          <div style={{ textAlign: 'center', padding: '44px 16px' }}>
            <Loader2
              size={28}
              color="var(--primary-600)"
              className="spin"
              style={{ marginBottom: 10 }}
            />
            <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-500)' }}>
              Analyzing spending velocity, budgets, and goals with Gemini AI…
            </p>
          </div>
        ) : prediction ? (
          <div>
            {/* Hero Forecast Banner */}
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 22,
                background: 'var(--gradient-header)',
                color: '#FFFFFF',
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.2)',
                  fontSize: 11,
                  fontWeight: 600,
                  marginBottom: 8,
                }}
              >
                <TrendingUp size={12} />
                {Math.round(prediction.confidenceScore * 100)}% Forecast Confidence
              </div>
              <div
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  lineHeight: '22px',
                  marginBottom: 6,
                }}
              >
                {prediction.headline}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  lineHeight: '19px',
                  color: 'rgba(255,255,255,0.92)',
                }}
              >
                {prediction.summary}
              </p>
            </div>

            {/* 2-Column Forecast Numbers */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 10,
                marginBottom: 16,
              }}
            >
              <div className="card" style={{ padding: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--ink-500)', marginBottom: 4 }}>
                  Predicted Month Spend
                </div>
                <strong
                  style={{
                    fontSize: 17,
                    color: 'var(--expense)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatCurrency(prediction.predictedMonthSpend, currency)}
                </strong>
              </div>
              <div className="card" style={{ padding: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--ink-500)', marginBottom: 4 }}>
                  Predicted Month Income
                </div>
                <strong
                  style={{
                    fontSize: 17,
                    color: 'var(--income)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatCurrency(prediction.predictedMonthIncome, currency)}
                </strong>
              </div>
            </div>

            {/* Goal Pace Forecast */}
            <div
              className="card"
              style={{
                padding: '12px 14px',
                background: 'var(--primary-50)',
                borderColor: 'var(--primary-300)',
                marginBottom: 16,
                fontSize: 13,
                color: 'var(--ink-700)',
                lineHeight: '18px',
              }}
            >
              <strong style={{ color: 'var(--primary-600)' }}>Goal Pace AI: </strong>
              {prediction.goalForecastNote}
            </div>

            {/* Category Forecasts */}
            <h3
              style={{
                margin: '0 0 8px',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--ink-500)',
              }}
            >
              Category End-of-Month Trajectory
            </h3>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                marginBottom: 16,
              }}
            >
              {prediction.categoryForecasts.slice(0, 3).map((cf) => (
                <div
                  key={cf.category}
                  className="card"
                  style={{
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{cf.category}</div>
                    <div style={{ fontSize: 11, color: 'var(--ink-500)' }}>
                      {cf.note}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatCurrency(cf.projectedSpend, currency)}
                    </div>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        fontSize: 10,
                        fontWeight: 600,
                        color:
                          cf.status === 'over_budget'
                            ? 'var(--danger)'
                            : cf.status === 'watch'
                            ? '#D97706'
                            : 'var(--success)',
                      }}
                    >
                      {cf.status === 'over_budget' ? (
                        <AlertTriangle size={11} />
                      ) : (
                        <CheckCircle2 size={11} />
                      )}
                      {cf.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Actionable Recommendations */}
            <h3
              style={{
                margin: '0 0 8px',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--ink-500)',
              }}
            >
              Actionable Saving Steps
            </h3>
            <ul
              style={{
                margin: '0 0 16px',
                paddingLeft: 18,
                fontSize: 13,
                lineHeight: '19px',
                color: 'var(--ink-700)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {prediction.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>

            {/* Interactive Ask Gemini Prompt Bar */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                overflowX: 'auto',
                paddingBottom: 8,
              }}
            >
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => {
                    setQuestion(qp);
                    void runForecast(qp);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: '1px solid var(--line)',
                    background: 'var(--bg)',
                    color: 'var(--ink-700)',
                    fontSize: 12,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {qp}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!question.trim()) return;
                void runForecast(question.trim());
              }}
              style={{
                display: 'flex',
                gap: 8,
                marginTop: 6,
              }}
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask Gemini about your spending or goals…"
                style={{
                  flex: 1,
                  height: 44,
                  padding: '0 14px',
                  borderRadius: 999,
                  border: '1.5px solid var(--line)',
                  background: 'var(--bg)',
                  fontSize: 14,
                  color: 'var(--ink-900)',
                }}
              />
              <button
                type="submit"
                disabled={loading}
                aria-label="Send question to Gemini"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  border: 0,
                  background: 'var(--gradient-fab)',
                  color: '#FFFFFF',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {loading ? (
                  <Loader2 size={17} className="spin" />
                ) : (
                  <Send size={17} />
                )}
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
};
