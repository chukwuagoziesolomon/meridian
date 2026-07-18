import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

const DAILY_RETURN_RATES: Record<string, number> = {
  seedling: 0.0003,
  grove: 0.0004,
  canopy: 0.0005,
};

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const activePlans = await prisma.plan.findMany({
      where: { status: 'active' },
    });

    const now = new Date();
    const results = [];

    for (const plan of activePlans) {
      const dailyRate = DAILY_RETURN_RATES[plan.planId] || 0.0003;
      const dailyReturn = plan.currentValue * dailyRate;
      const newValue = plan.currentValue + dailyReturn;

      const updatedPlan = await prisma.plan.update({
        where: { id: plan.id },
        data: {
          currentValue: newValue,
          dailyReturn,
          lastReturnAt: now,
        },
      });

      await prisma.transaction.create({
        data: {
          userId: plan.userId,
          type: 'dividend',
          label: 'Daily return',
          detail: `${plan.name} plan · ${(dailyRate * 100).toFixed(2)}% daily`,
          amount: dailyReturn,
          status: 'Completed',
        },
      });

      await prisma.portfolioSnapshot.create({
        data: {
          userId: plan.userId,
          date: now,
          growth: newValue,
          equity: plan.planId === 'canopy' ? 0.5 * newValue : plan.planId === 'grove' ? 0.45 * newValue : 0.3 * newValue,
          fixedIncome: plan.planId === 'canopy' ? 0.2 * newValue : plan.planId === 'grove' ? 0.3 * newValue : 0.5 * newValue,
          realAssets: plan.planId === 'canopy' ? 0.2 * newValue : plan.planId === 'grove' ? 0.15 * newValue : 0.1 * newValue,
          privateCredit: plan.planId === 'canopy' ? 0.1 * newValue : plan.planId === 'grove' ? 0.1 * newValue : 0.1 * newValue,
          contribution: 0,
        },
      });

      results.push({
        planId: plan.id,
        userId: plan.userId,
        dailyReturn,
        newValue,
      });
    }

    return NextResponse.json({
      message: `Processed daily returns for ${results.length} plans`,
      results,
    }, { status: 200 });
  } catch (error) {
    console.error('Daily returns error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ message: 'Use POST to trigger daily returns' }, { status: 200 });
}
