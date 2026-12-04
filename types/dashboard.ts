export interface DashboardStats {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  change: string;
  up?: boolean;
  decimals?: number;
}

export interface Snapshot {
  id: string;
  date: string;
  growth: number;
  equity: number;
  fixedIncome: number;
  realAssets: number;
  privateCredit: number;
  contribution: number;
}

export interface PlanAllocation {
  planId: string;
  name: string;
  amount: number;
  value: number;
}

export interface DailyContribution {
  date: string;
  amount: number;
}

export interface ActivityItem {
  label: string;
  detail: string;
  time: string;
}
