export type TransactionType = 'expense' | 'income' | 'transfer';
export type GoalStatus = 'on_track' | 'behind' | 'off_target' | 'completed';
export type ThemePreference = 'light' | 'dark' | 'system';
export type AppTab = 'home' | 'report' | 'plan' | 'settings';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'INR';
  theme: ThemePreference;
  biometricEnabled: boolean;
  isPro: boolean;
}

export interface Account {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'credit_card' | 'cash' | 'ewallet';
  balance: number;
  color: string;
  icon: string;
  isDefault?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  kind: 'expense' | 'income';
  icon: string;
  color: string;
  lastMonthTotal?: number;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number; // positive magnitude; direction comes from `type`
  type: TransactionType;
  currency: string;
  categoryId: string;
  accountId: string;
  transferToAccountId?: string;
  date: string; // YYYY-MM-DD
  note?: string;
  tags: string[];
  isPinned?: boolean;
  balanceAfter?: number;
}

export interface Goal {
  id: string;
  title: string;
  icon: string;
  color: string;
  saved: number;
  target: number;
  expectedPacePct: number;
  deadline: string; // YYYY-MM-DD
  status: GoalStatus;
}

export interface Budget {
  id: string;
  title: string;
  icon: string;
  color: string;
  spent: number;
  limit: number;
  categoryId?: string;
}

export interface CategoryForecast {
  category: string;
  currentSpend: number;
  projectedSpend: number;
  status: 'safe' | 'watch' | 'over_budget';
  note: string;
}

export interface AiPredictionResult {
  headline: string;
  summary: string;
  predictedMonthSpend: number;
  predictedMonthIncome: number;
  predictedNetSavings: number;
  confidenceScore: number;
  goalForecastNote: string;
  recommendations: string[];
  categoryForecasts: CategoryForecast[];
  source: 'gemini-api' | 'smart-local-model';
  generatedAt: string;
}
