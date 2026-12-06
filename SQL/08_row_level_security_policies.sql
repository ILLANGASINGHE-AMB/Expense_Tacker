-- ============================================================================
-- File: 08_row_level_security_policies.sql
-- Purpose: Strict multi-tenant Row Level Security (RLS) for Supabase
-- ============================================================================

ALTER TABLE public.profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_predictions     ENABLE ROW LEVEL SECURITY;

-- Profiles: users can view and update only their own profile
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Accounts: full CRUD restricted to owner
DROP POLICY IF EXISTS "accounts_crud_own" ON public.accounts;
CREATE POLICY "accounts_crud_own" ON public.accounts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Categories: everyone can read system defaults; users manage their own custom categories
DROP POLICY IF EXISTS "categories_select_system_or_own" ON public.categories;
CREATE POLICY "categories_select_system_or_own" ON public.categories
  FOR SELECT USING (is_system = TRUE OR auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_modify_own" ON public.categories;
CREATE POLICY "categories_modify_own" ON public.categories
  FOR ALL USING (auth.uid() = user_id AND is_system = FALSE)
  WITH CHECK (auth.uid() = user_id AND is_system = FALSE);

-- Transactions: full CRUD restricted to owner
DROP POLICY IF EXISTS "transactions_crud_own" ON public.transactions;
CREATE POLICY "transactions_crud_own" ON public.transactions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Goals: full CRUD restricted to owner
DROP POLICY IF EXISTS "goals_crud_own" ON public.goals;
CREATE POLICY "goals_crud_own" ON public.goals
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Goal Contributions: full CRUD restricted to owner
DROP POLICY IF EXISTS "goal_contributions_crud_own" ON public.goal_contributions;
CREATE POLICY "goal_contributions_crud_own" ON public.goal_contributions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Budgets: full CRUD restricted to owner
DROP POLICY IF EXISTS "budgets_crud_own" ON public.budgets;
CREATE POLICY "budgets_crud_own" ON public.budgets
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- AI Predictions: full CRUD restricted to owner
DROP POLICY IF EXISTS "ai_predictions_crud_own" ON public.ai_predictions;
CREATE POLICY "ai_predictions_crud_own" ON public.ai_predictions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Optional Supabase Storage Buckets for receipts & avatars
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('avatars', 'avatars', TRUE),
  ('receipts', 'receipts', FALSE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_owner_write" ON storage.objects;
CREATE POLICY "avatars_owner_write" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "receipts_owner_all" ON storage.objects;
CREATE POLICY "receipts_owner_all" ON storage.objects
  FOR ALL USING (
    bucket_id = 'receipts' AND (storage.foldername(name))[1] = auth.uid()::TEXT
  )
  WITH CHECK (
    bucket_id = 'receipts' AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );
