import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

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

  const snapshots = await prisma.portfolioSnapshot.findMany({
    where: {
      userId: user.id,
      date: { gte: thirtyDaysAgo },
    },
    orderBy: { date: 'asc' },
  });

  if (snapshots.length === 0) {
    const initialSnapshot = await prisma.portfolioSnapshot.create({
      data: {
        userId: user.id,
        growth: 258900,
        equity: 0.42 * 258900,
        fixedIncome: 0.28 * 258900,
        realAssets: 0.18 * 258900,
        privateCredit: 0.12 * 258900,
        contribution: 0,
      },
    });
    return NextResponse.json({ snapshots: [initialSnapshot] }, { status: 200 });
  }

  return NextResponse.json({ snapshots }, { status: 200 });
}
