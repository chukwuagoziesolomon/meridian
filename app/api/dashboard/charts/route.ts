import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { investmentPlans } from '@/lib/plans';

export async function GET(request: Request) {
  const token = request.headers.get('cookie')?.split('auth-token=')[1]?.split(';')[0];
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: token },
    select: { id: true },
  });

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [storedSnapshots, plans, depositTransactions] = await Promise.all([
    prisma.portfolioSnapshot.findMany({
      where: {
        userId: user.id,
        date: { gte: thirtyDaysAgo },
      },
      orderBy: { date: 'asc' },
    }),
    prisma.plan.findMany({
      where: { userId: user.id },
      select: { planId: true, name: true, currentValue: true, invested: true },
    }),
    prisma.transaction.findMany({
      where: {
        userId: user.id,
        type: 'deposit',
        status: 'Completed',
        date: { gte: thirtyDaysAgo },
      },
      select: { date: true, amount: true },
      orderBy: { date: 'asc' },
    }),
  ]);

  const snapshots = storedSnapshots
    // Exclude the synthetic fallback snapshot previously inserted by this endpoint.
    .filter((snapshot) => {
      const isOldFallback =
        snapshot.growth === 258900 &&
        Math.abs(snapshot.equity - 108738) < 0.01 &&
        Math.abs(snapshot.fixedIncome - 72492) < 0.01 &&
        Math.abs(snapshot.realAssets - 46602) < 0.01 &&
        Math.abs(snapshot.privateCredit - 31068) < 0.01 &&
        snapshot.contribution === 0;
      return !isOldFallback;
    })
    .reduce<typeof storedSnapshots>((daily, snapshot) => {
      const day = snapshot.date.toISOString().slice(0, 10);
      const existing = daily.find((item) => item.date.toISOString().slice(0, 10) === day);
      if (existing) {
        existing.growth += snapshot.growth;
        existing.equity += snapshot.equity;
        existing.fixedIncome += snapshot.fixedIncome;
        existing.realAssets += snapshot.realAssets;
        existing.privateCredit += snapshot.privateCredit;
        existing.contribution += snapshot.contribution;
      } else {
        daily.push({ ...snapshot });
      }
      return daily;
    }, []);

  const amountsByPlan = plans.reduce<Map<string, { name: string; amount: number }>>(
    (totals, plan) => {
      const amount = plan.currentValue > 0 ? plan.currentValue : plan.invested;
      if (amount <= 0) return totals;
      const config = investmentPlans.find((item) => item.id === plan.planId);
      const name = config?.displayName ?? plan.name;
      const existing = totals.get(plan.planId);
      totals.set(plan.planId, { name, amount: (existing?.amount ?? 0) + amount });
      return totals;
    },
    new Map()
  );
  const totalPlanValue = Array.from(amountsByPlan.values()).reduce(
    (total, plan) => total + plan.amount,
    0
  );
  const allocation = Array.from(amountsByPlan.entries()).map(([planId, plan]) => ({
    planId,
    name: plan.name,
    amount: plan.amount,
    value: totalPlanValue > 0 ? (plan.amount / totalPlanValue) * 100 : 0,
  }));

  const contributionsByDay = depositTransactions.reduce<Map<string, number>>(
    (daily, transaction) => {
      const date = transaction.date.toISOString().slice(0, 10);
      daily.set(date, (daily.get(date) ?? 0) + transaction.amount);
      return daily;
    },
    new Map()
  );
  const contributions = Array.from(contributionsByDay, ([date, amount]) => ({
    date,
    amount,
  }));

  return NextResponse.json({ snapshots, allocation, contributions }, { status: 200 });
}
