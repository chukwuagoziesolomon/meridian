import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { investmentPlans } from '@/lib/plans';

const DAY_MS = 24 * 60 * 60 * 1000;

async function processDailyReturns(request: Request) {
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
      const planConfig = investmentPlans.find((p) => p.id === plan.planId);
      if (!planConfig) {
        console.warn(`Skipping plan ${plan.id}: no configuration for "${plan.planId}"`);
        continue;
      }

      const elapsedDays = Math.min(
        planConfig.durationDays,
        Math.max(0, Math.floor((now.getTime() - plan.createdAt.getTime()) / DAY_MS))
      );
      let expectedLastReturnAt = plan.lastReturnAt;
      let lastProcessedDay = expectedLastReturnAt
        ? Math.floor((expectedLastReturnAt.getTime() - plan.createdAt.getTime()) / DAY_MS)
        : 0;
      let currentValue = plan.currentValue;
      let processedDays = 0;

      while (lastProcessedDay < elapsedDays) {
        const dayNumber = lastProcessedDay + 1;
        const processedAt = new Date(plan.createdAt.getTime() + dayNumber * DAY_MS);
        const dailyReturn = Math.round(currentValue * planConfig.dailyRate * 100) / 100;
        const newValue = currentValue + dailyReturn;
        const isFinalDay = dayNumber >= planConfig.durationDays;

        const claimed = await prisma.$transaction(async (tx) => {
          const claim = await tx.plan.updateMany({
            where: {
              id: plan.id,
              status: 'active',
              lastReturnAt: expectedLastReturnAt,
            },
            data: {
              currentValue: newValue,
              dailyReturn,
              lastReturnAt: processedAt,
              ...(isFinalDay && { status: 'completed' }),
            },
          });

          if (claim.count === 0) return false;

          await tx.transaction.create({
            data: {
              userId: plan.userId,
              type: 'dividend',
              label: 'Daily return',
              detail: `${plan.name} plan · ${(planConfig.dailyRate * 100).toFixed(2)}% daily`,
              amount: dailyReturn,
              date: processedAt,
              status: 'Completed',
            },
          });

          const isCompounding = planConfig.dailyRate > 0.1;
          await tx.portfolioSnapshot.create({
            data: {
              userId: plan.userId,
              date: processedAt,
              growth: newValue,
              equity: (isCompounding ? 0.5 : 0.3) * newValue,
              fixedIncome: (isCompounding ? 0.2 : 0.5) * newValue,
              realAssets: (isCompounding ? 0.2 : 0.1) * newValue,
              privateCredit: 0.1 * newValue,
              contribution: 0,
            },
          });

          return true;
        });

        if (!claimed) break;

        currentValue = newValue;
        expectedLastReturnAt = processedAt;
        lastProcessedDay = dayNumber;
        processedDays += 1;
      }

      if (processedDays > 0) {
        results.push({
          planId: plan.id,
          processedDays,
          currentValue,
          status: lastProcessedDay >= planConfig.durationDays ? 'completed' : 'active',
        });
      }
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

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const GET = processDailyReturns;
export const POST = processDailyReturns;
