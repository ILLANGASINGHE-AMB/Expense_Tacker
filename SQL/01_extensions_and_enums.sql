-- ============================================================================
-- File: 01_extensions_and_enums.sql
-- Purpose: Enable required PostgreSQL extensions and define domain ENUM types
-- Target: Supabase (PostgreSQL 15+)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'transaction_type') THEN
    CREATE TYPE public.transaction_type AS ENUM ('expense', 'income', 'transfer');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_type') THEN
    CREATE TYPE public.account_type AS ENUM ('checking', 'savings', 'credit_card', 'cash', 'ewallet');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'goal_status') THEN
    CREATE TYPE public.goal_status AS ENUM ('on_track', 'behind', 'off_target', 'completed', 'archived');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'theme_preference') THEN
    CREATE TYPE public.theme_preference AS ENUM ('light', 'dark', 'system');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'insight_type') THEN
    CREATE TYPE public.insight_type AS ENUM (
      'spending_forecast',
      'budget_alert',
      'goal_pace',
      'saving_opportunity',
      'anomaly_detection'
    );
  END IF;
END
$$;
