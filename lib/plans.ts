export type InvestmentPlan = {
  id: string;
  category: 'Starter' | 'Professional' | 'Enterprise';
  name: string;
  displayName: string;
  min: number;
  max: number | null;
  dailyRate: number;
  duration: string;
  durationDays: number;
  principal: 'Returned';
  withdrawal: 'Instant';
  featured?: boolean;
};

export const investmentPlans: InvestmentPlan[] = [
  {
    id: 'starter',
    category: 'Starter',
    name: 'Starter',
    displayName: 'Starter Plan',
    min: 100,
    max: 4999,
    dailyRate: 0.05,
    duration: '4 days',
    durationDays: 4,
    principal: 'Returned',
    withdrawal: 'Instant',
  },
  {
    id: 'professional',
    category: 'Professional',
    name: 'Professional',
    displayName: 'Professional Plan',
    min: 5000,
    max: 19999,
    dailyRate: 0.05,
    duration: '8 days',
    durationDays: 8,
    principal: 'Returned',
    withdrawal: 'Instant',
  },
  {
    id: 'enterprise',
    category: 'Enterprise',
    name: 'Enterprise',
    displayName: 'Enterprise Plan',
    min: 20000,
    max: null,
    dailyRate: 0.05,
    duration: '12 days',
    durationDays: 12,
    principal: 'Returned',
    withdrawal: 'Instant',
  },
  {
    id: 'compounding-mode-1',
    category: 'Professional',
    name: 'Professional Compounding',
    displayName: 'Professional Compounding Mode 1',
    min: 25000,
    max: 49999,
    dailyRate: 0.15,
    duration: '4 weeks',
    durationDays: 28,
    principal: 'Returned',
    withdrawal: 'Instant',
  },
  {
    id: 'compounding-mode-2',
    category: 'Professional',
    name: 'Professional Compounding',
    displayName: 'Professional Compounding Mode 2',
    min: 50000,
    max: null,
    dailyRate: 0.175,
    duration: '6 weeks',
    durationDays: 42,
    principal: 'Returned',
    withdrawal: 'Instant',
    featured: true,
  },
];
