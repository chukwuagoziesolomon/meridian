import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';

export async function GET(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const referrals = await prisma.referral.findMany({
    where: { referrerId: user.id },
    include: {
      referee: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const referred = referrals.map((r) => ({
    id: r.id,
    name: r.referee.name?.trim() || r.referee.email,
    refereeName: r.referee.name?.trim() || null,
    referee: {
      id: r.referee.id,
      name: r.referee.name?.trim() || null,
    },
    joinedAt: r.createdAt,
    status: r.status,
    earned: r.earned || 0,
  }));

  return NextResponse.json({ referred }, { status: 200 });
}
