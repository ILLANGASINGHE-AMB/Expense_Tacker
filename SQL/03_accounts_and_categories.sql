-- ============================================================================
-- File: 03_accounts_and_categories.sql
-- Purpose: Wallets / Bank Accounts and System + Custom Categories
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.accounts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  type            public.account_type NOT NULL DEFAULT 'checking',
  currency        CHAR(3) NOT NULL DEFAULT 'USD',
  balance         NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  color           TEXT NOT NULL DEFAULT '#7C4DFF',
  icon            TEXT NOT NULL DEFAULT 'wallet',
  is_default      BOOLEAN NOT NULL DEFAULT FALSE,
  is_archived     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON public.accounts(user_id);

DROP TRIGGER IF EXISTS trg_accounts_updated_at ON public.accounts;
CREATE TRIGGER trg_accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Categories support both system defaults (user_id IS NULL) and per-user custom categories
CREATE TABLE IF NOT EXISTS public.categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL,
  kind            public.transaction_type NOT NULL DEFAULT 'expense',
  icon            TEXT NOT NULL DEFAULT 'shopping-bag',
  color           TEXT NOT NULL DEFAULT '#7C4DFF',
  sort_order      INT NOT NULL DEFAULT 100,
  is_system       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, slug, kind)
);

CREATE INDEX IF NOT EXISTS idx_categories_user_kind ON public.categories(user_id, kind);
