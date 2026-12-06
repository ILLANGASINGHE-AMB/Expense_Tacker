-- ============================================================================
-- File: 06_ai_predictions_and_insights.sql
-- Purpose: Store Google Gemini AI spending predictions, forecasts, and insights
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_predictions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_month            DATE NOT NULL DEFAULT date_trunc('month', CURRENT_DATE)::DATE,
  insight_kind            public.insight_type NOT NULL DEFAULT 'spending_forecast',
  headline                TEXT NOT NULL,
  summary                 TEXT NOT NULL,
  predicted_month_spend   NUMERIC(14, 2),
  predicted_month_income  NUMERIC(14, 2),
  predicted_net_savings   NUMERIC(14, 2),
  confidence_score        NUMERIC(4, 3) CHECK (confidence_score BETWEEN 0 AND 1),
  recommendations         JSONB NOT NULL DEFAULT '[]'::JSONB,
  category_forecasts      JSONB NOT NULL DEFAULT '[]'::JSONB,
  model_name              TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
  is_dismissed            BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at              TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_predictions_user_period
  ON public.ai_predictions(user_id, period_month DESC, created_at DESC);
