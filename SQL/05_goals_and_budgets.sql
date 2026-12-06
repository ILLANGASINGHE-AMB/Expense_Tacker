-- ============================================================================
-- File: 05_goals_and_budgets.sql
-- Purpose: Savings Goals ("House by the Sea", etc.) and Monthly Category Budgets
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.goals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  icon            TEXT NOT NULL DEFAULT 'home',
  color           TEXT NOT NULL DEFAULT '#F0795A',
  saved_amount    NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (saved_amount >= 0),
  target_amount   NUMERIC(14, 2) NOT NULL CHECK (target_amount > 0),
  start_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  deadline        DATE NOT NULL,
  status          public.goal_status NOT NULL DEFAULT 'on_track',
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goals_user_status ON public.goals(user_id, status);

DROP TRIGGER IF EXISTS trg_goals_updated_at ON public.goals;
CREATE TRIGGER trg_goals_updated_at
  BEFORE UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically compute goal pace status (on_track / behind / off_target / completed)
CREATE OR REPLACE FUNCTION public.compute_goal_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_total_days   NUMERIC;
  v_elapsed_days NUMERIC;
  v_expected_pct NUMERIC;
  v_actual_pct   NUMERIC;
BEGIN
  IF NEW.status = 'archived' THEN
    RETURN NEW;
  END IF;

  IF NEW.saved_amount >= NEW.target_amount THEN
    NEW.status := 'completed';
    RETURN NEW;
  END IF;

  v_total_days := GREATEST(1, NEW.deadline - NEW.start_date);
  v_elapsed_days := GREATEST(0, LEAST(v_total_days, CURRENT_DATE - NEW.start_date));
  v_expected_pct := (v_elapsed_days / v_total_days) * 100.0;
  v_actual_pct := (NEW.saved_amount / NEW.target_amount) * 100.0;

  IF (v_expected_pct - v_actual_pct) >= 20 THEN
    NEW.status := 'off_target';
  ELSIF (v_expected_pct - v_actual_pct) >= 8 THEN
    NEW.status := 'behind';
  ELSE
    NEW.status := 'on_track';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_goals_compute_status ON public.goals;
CREATE TRIGGER trg_goals_compute_status
  BEFORE INSERT OR UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION public.compute_goal_status();

CREATE TABLE IF NOT EXISTS public.goal_contributions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id         UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount          NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  contributed_on  DATE NOT NULL DEFAULT CURRENT_DATE,
  note            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Budgets / Savings Envelopes shown in "My Plan"
CREATE TABLE IF NOT EXISTS public.budgets (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id         UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  title               TEXT NOT NULL,
  icon                TEXT NOT NULL DEFAULT 'car',
  color               TEXT NOT NULL DEFAULT '#7C4DFF',
  spent_override      NUMERIC(14, 2),
  limit_amount        NUMERIC(14, 2) NOT NULL CHECK (limit_amount > 0),
  period_month        DATE NOT NULL DEFAULT date_trunc('month', CURRENT_DATE)::DATE,
  alert_threshold_pct INT NOT NULL DEFAULT 80 CHECK (alert_threshold_pct BETWEEN 1 AND 100),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON public.budgets(user_id, period_month);

DROP TRIGGER IF EXISTS trg_budgets_updated_at ON public.budgets;
CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
