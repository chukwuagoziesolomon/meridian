import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

const plans = [
  {
    id: 'seedling',
    name: 'Seedling',
    min: 1000,
    range: '6–9%',
    risk: 'Conservative',
    lock: 'No lock-in',
    fee: '0.65%',
    desc: 'Mostly fixed income and blue-chip equities. Built for capital preservation with modest growth.',
  },
  {
    id: 'grove',
    name: 'Grove',
    min: 10000,
    range: '9–13%',
    risk: 'Balanced',
    lock: '90-day notice',
    fee: '0.45%',
    desc: 'A diversified core of global equities, real assets, and credit. Our most popular plan.',
    featured: true,
  },
  {
    id: 'canopy',
    name: 'Canopy',
    min: 50000,
    range: '13–18%',
    risk: 'Growth',
    lock: '1-year lock-in',
    fee: '0.30%',
    desc: 'Higher equity weight and private credit access for investors with a longer runway.',
  },
];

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

  const activePlans = await prisma.plan.findMany({
    where: { userId: user.id },
  });

  const plansWithReturns = activePlans.map((plan) => {
    const planConfig = plans.find((p) => p.id === plan.planId);
    const pct = Math.round((plan.invested / plan.target) * 100);
    const currentValue = plan.currentValue || plan.invested;
    const dailyReturn = plan.dailyReturn || 0;
    return {
      ...plan,
      planConfig,
      pct,
      currentValue,
      dailyReturn,
    };
  });

  return NextResponse.json({ plans, activePlans: plansWithReturns }, { status: 200 });
}

export async function POST(request: Request) {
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

  try {
    const body = await request.json();
    const { planId, amount } = body;

    const plan = plans.find((p) => p.id === planId);
    if (!plan) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    if (!amount || amount < plan.min) {
      return NextResponse.json(
        { error: `Minimum investment for ${plan.name} is $${plan.min.toLocaleString()}` },
        { status: 400 }
      );
    }

    const existing = await prisma.plan.findFirst({
      where: { userId: user.id, planId },
    });

    if (existing) {
      const updated = await prisma.plan.update({
        where: { id: existing.id },
        data: { invested: { increment: amount } },
      });
      return NextResponse.json({ message: 'Investment added', plan: updated }, { status: 200 });
    }

    const newPlan = await prisma.plan.create({
      data: {
        userId: user.id,
        planId,
        name: plan.name,
        invested: amount,
        target: plan.min * 3,
      },
    });

    return NextResponse.json({ message: 'Plan created', plan: newPlan }, { status: 201 });
  } catch (error) {
    console.error('Plan error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
