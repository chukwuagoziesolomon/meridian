import { NextResponse } from 'next/server';
import { uploadImage, deleteImage } from '@/lib/cloudinary';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const token = request.headers.get('cookie')?.split('auth-token=')[1]?.split(';')[0];

    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: token },
      select: { id: true, image: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    const publicIdToDelete = user.image;

    const result = await uploadImage(file);

    if (publicIdToDelete) {
      try {
        await deleteImage(publicIdToDelete);
      } catch {
        // ignore cleanup errors
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { image: result.public_id },
      select: { id: true, email: true, name: true, image: true },
    });

    return NextResponse.json(
      { url: result.secure_url, publicId: result.public_id, user: updatedUser },
      { status: 200 }
    );
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}
