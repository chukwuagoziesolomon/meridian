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

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get('filter') || 'all';
  const query = searchParams.get('query') || '';

  const where: any = { userId: user.id };
  if (filter !== 'all') {
    where.type = filter;
  }
  if (query) {
    where.OR = [
      { label: { contains: query, mode: 'insensitive' } },
      { detail: { contains: query, mode: 'insensitive' } },
      { id: { contains: query, mode: 'insensitive' } },
    ];
  }

  const transactions = await prisma.transaction.findMany({
    where,
    orderBy: { date: 'desc' },
  });

  return NextResponse.json({ transactions }, { status: 200 });
}
