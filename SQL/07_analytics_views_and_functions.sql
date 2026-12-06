-- ============================================================================
-- File: 07_analytics_views_and_functions.sql
-- Purpose: Aggregated RPC functions for Home, Report, My Plan, and Gemini AI
-- ============================================================================

-- 1. Monthly Home Summary: total balance, month income, month expenses, week delta
CREATE OR REPLACE FUNCTION public.get_monthly_summary(
  p_month DATE DEFAULT date_trunc('month', CURRENT_DATE)::DATE
)
RETURNS TABLE (
  current_balance     NUMERIC(14, 2),
  month_income        NUMERIC(14, 2),
  month_expenses      NUMERIC(14, 2),
  weekly_net_change   NUMERIC(14, 2)
)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_month_start DATE := date_trunc('month', p_month)::DATE;
  v_month_end   DATE := (date_trunc('month', p_month) + INTERVAL '1 month - 1 day')::DATE;
BEGIN
  RETURN QUERY
  SELECT
    COALESCE((
      SELECT SUM(a.balance)
      FROM public.accounts a
      WHERE a.user_id = auth.uid() AND a.is_archived = FALSE
    ), 0.00)::NUMERIC(14, 2) AS current_balance,

    COALESCE((
      SELECT SUM(t.amount)
      FROM public.transactions t
      WHERE t.user_id = auth.uid()
        AND t.type = 'income'
        AND t.occurred_on BETWEEN v_month_start AND v_month_end
    ), 0.00)::NUMERIC(14, 2) AS month_income,

    COALESCE((
      SELECT SUM(t.amount)
      FROM public.transactions t
      WHERE t.user_id = auth.uid()
        AND t.type = 'expense'
        AND t.occurred_on BETWEEN v_month_start AND v_month_end
    ), 0.00)::NUMERIC(14, 2) AS month_expenses,

    COALESCE((
      SELECT SUM(CASE WHEN t.type = 'income' THEN t.amount WHEN t.type = 'expense' THEN -t.amount ELSE 0 END)
      FROM public.transactions t
      WHERE t.user_id = auth.uid()
        AND t.occurred_on >= (CURRENT_DATE - INTERVAL '7 days')
    ), 0.00)::NUMERIC(14, 2) AS weekly_net_change;
END;
$$;

-- 2. Category Breakdown for Report screen (Donut & Bar chart + vs last month %)
CREATE OR REPLACE FUNCTION public.get_category_report(
  p_month DATE DEFAULT date_trunc('month', CURRENT_DATE)::DATE,
  p_type  public.transaction_type DEFAULT 'expense'
)
RETURNS TABLE (
  category_id        UUID,
  category_name      TEXT,
  category_icon      TEXT,
  category_color     TEXT,
  total_amount       NUMERIC(14, 2),
  share_of_total_pct NUMERIC(5, 2),
  vs_last_month_pct  NUMERIC(6, 2)
)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_curr_start DATE := date_trunc('month', p_month)::DATE;
  v_curr_end   DATE := (date_trunc('month', p_month) + INTERVAL '1 month - 1 day')::DATE;
  v_prev_start DATE := (date_trunc('month', p_month) - INTERVAL '1 month')::DATE;
  v_prev_end   DATE := (date_trunc('month', p_month) - INTERVAL '1 day')::DATE;
  v_grand_total NUMERIC(14, 2);
BEGIN
  SELECT COALESCE(SUM(t.amount), 0)
    INTO v_grand_total
    FROM public.transactions t
   WHERE t.user_id = auth.uid()
     AND t.type = p_type
     AND t.occurred_on BETWEEN v_curr_start AND v_curr_end;

  RETURN QUERY
  WITH curr AS (
    SELECT t.category_id, SUM(t.amount) AS amt
      FROM public.transactions t
     WHERE t.user_id = auth.uid()
       AND t.type = p_type
       AND t.occurred_on BETWEEN v_curr_start AND v_curr_end
     GROUP BY t.category_id
  ),
  prev AS (
    SELECT t.category_id, SUM(t.amount) AS amt
      FROM public.transactions t
     WHERE t.user_id = auth.uid()
       AND t.type = p_type
       AND t.occurred_on BETWEEN v_prev_start AND v_prev_end
     GROUP BY t.category_id
  )
  SELECT
    c.id AS category_id,
    COALESCE(c.name, 'Uncategorized') AS category_name,
    COALESCE(c.icon, 'help-circle') AS category_icon,
    COALESCE(c.color, '#9A9AA6') AS category_color,
    curr.amt::NUMERIC(14, 2) AS total_amount,
    CASE WHEN v_grand_total > 0
      THEN ROUND((curr.amt / v_grand_total) * 100.0, 1)
      ELSE 0
    END::NUMERIC(5, 2) AS share_of_total_pct,
    CASE WHEN COALESCE(prev.amt, 0) > 0
      THEN ROUND(((curr.amt - prev.amt) / prev.amt) * 100.0, 1)
      ELSE 0
    END::NUMERIC(6, 2) AS vs_last_month_pct
  FROM curr
  LEFT JOIN public.categories c ON c.id = curr.category_id
  LEFT JOIN prev ON prev.category_id IS NOT DISTINCT FROM curr.category_id
  ORDER BY curr.amt DESC;
END;
$$;

-- 3. Historical Context Payload for Google Gemini AI Predictions
CREATE OR REPLACE FUNCTION public.get_spending_context_for_ai(
  p_months INT DEFAULT 3
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_payload JSONB;
BEGIN
  SELECT jsonb_build_object(
    'generated_at', NOW(),
    'monthly_totals', COALESCE((
      SELECT jsonb_agg(row_to_json(m))
      FROM (
        SELECT
          to_char(date_trunc('month', t.occurred_on), 'YYYY-MM') AS month,
          SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END) AS income,
          SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END) AS expenses
        FROM public.transactions t
        WHERE t.user_id = auth.uid()
          AND t.occurred_on >= (date_trunc('month', CURRENT_DATE) - (p_months || ' months')::INTERVAL)
        GROUP BY 1
        ORDER BY 1 ASC
      ) m
    ), '[]'::JSONB),
    'goals', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'title', g.title,
        'saved', g.saved_amount,
        'target', g.target_amount,
        'deadline', g.deadline,
        'status', g.status
      ))
      FROM public.goals g
      WHERE g.user_id = auth.uid() AND g.status <> 'archived'
    ), '[]'::JSONB)
  ) INTO v_payload;

  RETURN v_payload;
END;
$$;
