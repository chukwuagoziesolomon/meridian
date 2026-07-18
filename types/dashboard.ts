export interface DashboardStats {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  change: string;
  up: boolean;
  decimals?: number;
}

export interface GrowthData {
  m: string;
  v: number;
}

export interface AllocationItem {
  name: string;
  value: number;
  color: string;
}

export interface ContributionItem {
  m: string;
  v: number;
}

export interface ActivityItem {
  label: string;
  detail: string;
  time: string;
}

export interface DashboardData {
  stats: DashboardStats[];
  growth: GrowthData[];
  allocation: AllocationItem[];
  contributions: ContributionItem[];
  activity: ActivityItem[];
}
