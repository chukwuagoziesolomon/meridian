import prisma from '@/lib/prisma';

export async function getRequestUser(request: Request) {
  const token = request.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('auth-token='))
    ?.slice('auth-token='.length);

  if (!token) return null;

  const user = await prisma.user.findUnique({
    where: { id: token },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
      isBlocked: true,
      createdAt: true,
    },
  });

  if (!user || user.isBlocked) return null;
  return user;
}
