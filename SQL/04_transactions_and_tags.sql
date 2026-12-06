-- ============================================================================
-- File: 04_transactions_and_tags.sql
-- Purpose: Core transactions ledger with automatic account balance syncing
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.transactions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_id              UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  transfer_to_account_id  UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  category_id             UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  type                    public.transaction_type NOT NULL DEFAULT 'expense',
  title                   TEXT NOT NULL,
  amount                  NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  currency                CHAR(3) NOT NULL DEFAULT 'USD',
  occurred_on             DATE NOT NULL DEFAULT CURRENT_DATE,
  note                    TEXT,
  tags                    TEXT[] NOT NULL DEFAULT '{}',
  receipt_url             TEXT,
  is_pinned               BOOLEAN NOT NULL DEFAULT FALSE,
  balance_after           NUMERIC(14, 2),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_transfer_destination CHECK (
    (type <> 'transfer') OR (transfer_to_account_id IS NOT NULL AND transfer_to_account_id <> account_id)
  )
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date
  ON public.transactions(user_id, occurred_on DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_user_category
  ON public.transactions(user_id, category_id);

CREATE INDEX IF NOT EXISTS idx_transactions_pinned
  ON public.transactions(user_id, is_pinned) WHERE is_pinned = TRUE;

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Maintain account balances automatically when transactions are inserted, updated, or deleted
CREATE OR REPLACE FUNCTION public.sync_account_balance_on_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_balance NUMERIC(14, 2);
BEGIN
  -- Revert OLD effect on UPDATE or DELETE
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    IF OLD.type = 'income' THEN
      UPDATE public.accounts SET balance = balance - OLD.amount WHERE id = OLD.account_id;
    ELSIF OLD.type = 'expense' THEN
      UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
    ELSIF OLD.type = 'transfer' THEN
      UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
      IF OLD.transfer_to_account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance - OLD.amount WHERE id = OLD.transfer_to_account_id;
      END IF;
    END IF;
  END IF;

  -- Apply NEW effect on INSERT or UPDATE
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    IF NEW.type = 'income' THEN
      UPDATE public.accounts
         SET balance = balance + NEW.amount
       WHERE id = NEW.account_id
       RETURNING balance INTO v_new_balance;
    ELSIF NEW.type = 'expense' THEN
      UPDATE public.accounts
         SET balance = balance - NEW.amount
       WHERE id = NEW.account_id
       RETURNING balance INTO v_new_balance;
    ELSIF NEW.type = 'transfer' THEN
      UPDATE public.accounts
         SET balance = balance - NEW.amount
       WHERE id = NEW.account_id
       RETURNING balance INTO v_new_balance;

      IF NEW.transfer_to_account_id IS NOT NULL THEN
        UPDATE public.accounts
           SET balance = balance + NEW.amount
         WHERE id = NEW.transfer_to_account_id;
      END IF;
    END IF;

    NEW.balance_after := v_new_balance;
    RETURN NEW;
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_account_balance ON public.transactions;
CREATE TRIGGER trg_sync_account_balance
  BEFORE INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_account_balance_on_transaction();
