-- ============================================================================
-- File: 09_seed_default_categories_and_demo_data.sql
-- Purpose: Seed global system categories + helper to populate demo data per user
-- ============================================================================

INSERT INTO public.categories (user_id, name, slug, kind, icon, color, sort_order, is_system)
VALUES
  -- Expense categories (aligned with UI_Design.md palette)
  (NULL, 'Groceries',        'groceries',        'expense', 'shopping-cart',  '#4A9AF0', 10, TRUE),
  (NULL, 'Clothing & Shoes', 'clothing-shoes',   'expense', 'shirt',          '#F08A2B', 20, TRUE),
  (NULL, 'Housing & Rent',   'housing-rent',     'expense', 'home',           '#7C4DFF', 30, TRUE),
  (NULL, 'Cafes & Dining',   'cafes-dining',     'expense', 'coffee',         '#4A9AF0', 40, TRUE),
  (NULL, 'Transport',        'transport',        'expense', 'car',            '#66C47C', 50, TRUE),
  (NULL, 'Health & Wellness','health-wellness',  'expense', 'heart-pulse',    '#2FB36D', 60, TRUE),
  (NULL, 'Vacation & Travel','vacation-travel',  'expense', 'palmtree',       '#8B5CF6', 70, TRUE),
  (NULL, 'Cash & ATM',       'cash-atm',         'expense', 'wallet',         '#7C4DFF', 80, TRUE),
  (NULL, 'Other',            'other-expense',    'expense', 'layers',         '#9A9AA6', 99, TRUE),
  -- Income categories
  (NULL, 'Salary',           'salary',           'income',  'briefcase',      '#2FB36D', 10, TRUE),
  (NULL, 'Freelance',        'freelance',        'income',  'sparkles',       '#7C4DFF', 20, TRUE),
  (NULL, 'Investments',      'investments',      'income',  'trending-up',    '#4A9AF0', 30, TRUE),
  (NULL, 'Other Income',     'other-income',     'income',  'plus-circle',    '#66C47C', 99, TRUE)
ON CONFLICT (user_id, slug, kind) DO NOTHING;

-- Helper RPC to seed realistic demo data for the currently signed-in user
CREATE OR REPLACE FUNCTION public.seed_demo_data_for_current_user()
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_uid        UUID := auth.uid();
  v_acc_main   UUID;
  v_acc_card   UUID;
  v_cat_groc   UUID;
  v_cat_cloth  UUID;
  v_cat_home   UUID;
  v_cat_cafe   UUID;
  v_cat_cash   UUID;
  v_cat_sal    UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Must be authenticated to seed demo data';
  END IF;

  INSERT INTO public.accounts (user_id, name, type, balance, color, icon, is_default)
  VALUES (v_uid, 'Main Vault', 'checking', 83212.64, '#7C4DFF', 'wallet', TRUE)
  RETURNING id INTO v_acc_main;

  INSERT INTO public.accounts (user_id, name, type, balance, color, icon, is_default)
  VALUES (v_uid, 'Red Card', 'credit_card', 4245.21, '#E5384F', 'credit-card', FALSE)
  RETURNING id INTO v_acc_card;

  SELECT id INTO v_cat_groc  FROM public.categories WHERE slug = 'groceries'      AND is_system = TRUE LIMIT 1;
  SELECT id INTO v_cat_cloth FROM public.categories WHERE slug = 'clothing-shoes' AND is_system = TRUE LIMIT 1;
  SELECT id INTO v_cat_home  FROM public.categories WHERE slug = 'housing-rent'   AND is_system = TRUE LIMIT 1;
  SELECT id INTO v_cat_cafe  FROM public.categories WHERE slug = 'cafes-dining'   AND is_system = TRUE LIMIT 1;
  SELECT id INTO v_cat_cash  FROM public.categories WHERE slug = 'cash-atm'       AND is_system = TRUE LIMIT 1;
  SELECT id INTO v_cat_sal   FROM public.categories WHERE slug = 'salary'         AND is_system = TRUE LIMIT 1;

  INSERT INTO public.transactions (user_id, account_id, category_id, type, title, amount, occurred_on, tags, is_pinned)
  VALUES
    (v_uid, v_acc_main, v_cat_sal,   'income',  'Monthly Salary',      4875.12, CURRENT_DATE - 5, ARRAY['Payroll'], TRUE),
    (v_uid, v_acc_card, v_cat_cash,  'expense', 'Cash Withdrawal',      354.25, CURRENT_DATE - 1, ARRAY['Red Card'], FALSE),
    (v_uid, v_acc_card, v_cat_cafe,  'expense', 'Artisan Cafes',         12.49, CURRENT_DATE - 1, ARRAY['Vacation', 'Coffee'], FALSE),
    (v_uid, v_acc_main, v_cat_groc,  'expense', 'Whole Foods Market',  2520.00, CURRENT_DATE - 3, ARRAY['Family'], FALSE),
    (v_uid, v_acc_main, v_cat_cloth, 'expense', 'Winter Wardrobe',     1980.35, CURRENT_DATE - 6, ARRAY['Seasonal'], FALSE),
    (v_uid, v_acc_main, v_cat_home,  'expense', 'Apartment Lease',     3278.69, CURRENT_DATE - 8, ARRAY['Fixed'], TRUE);

  -- Goals (with UI_Design.md §14 data fixes applied: saved <= target)
  INSERT INTO public.goals (user_id, title, icon, color, saved_amount, target_amount, start_date, deadline)
  VALUES
    (v_uid, 'House by the Sea', 'home',     '#F0795A', 1000.00, 1750.00, CURRENT_DATE - 180, CURRENT_DATE + 45),
    (v_uid, 'Emergency Buffer', 'shield',   '#2FB36D', 8400.00, 10000.00, CURRENT_DATE - 120, CURRENT_DATE + 150);

  -- Budgets / Plan allocations
  INSERT INTO public.budgets (user_id, category_id, title, icon, color, spent_override, limit_amount)
  VALUES
    (v_uid, NULL, 'Save for a Car',       'car',            '#F0795A', 4125.00, 7500.00),
    (v_uid, NULL, 'Save for Education',   'graduation-cap', '#7C4DFF',  625.00, 2500.00),
    (v_uid, NULL, 'Vacation Fund',        'palmtree',       '#4A9AF0', 3250.00, 5000.00),
    (v_uid, NULL, 'Health Savings',       'heart-pulse',    '#2FB36D', 1350.00, 3000.00);
END;
$$;
