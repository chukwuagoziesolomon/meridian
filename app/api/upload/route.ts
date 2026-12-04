import { NextResponse } from 'next/server';
import { uploadImage, deleteImage, getCloudinaryImageUrl } from '@/lib/cloudinary';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';

export const runtime = 'nodejs';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Choose a JPEG, PNG, WebP, or GIF image' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'Image must be larger than 0 bytes and no more than 5 MB' },
        { status: 400 }
      );
    }

    const result = await uploadImage(file);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { image: result.secure_url },
      select: { id: true, email: true, name: true, image: true, createdAt: true },
    });

    if (user.image) {
      try {
        await deleteImage(user.image);
      } catch (cleanupError) {
        console.error('Previous profile image cleanup failed:', cleanupError);
      }
    }

    return NextResponse.json(
      { url: result.secure_url, user: updatedUser },
      { status: 200 }
    );
  } catch (error) {
    console.error('Upload error:', error);
    if (error instanceof Error && error.message === 'Cloudinary is not configured') {
      return NextResponse.json(
        { error: 'Profile photo uploads are not configured. Please contact support.' },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}
