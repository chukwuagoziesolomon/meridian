import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export function getCloudinaryImageUrl(imageReference: string | null): string | null {
  if (!imageReference) return null;
  if (/^https?:\/\//i.test(imageReference)) return imageReference;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return imageReference;

  const publicId = imageReference
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `https://res.cloudinary.com/${cloudName}/image/upload/${publicId}`;
}

function getPublicId(imageReference: string): string {
  if (!/^https?:\/\//i.test(imageReference)) return imageReference;

  const path = new URL(imageReference).pathname.split('/').filter(Boolean);
  const uploadIndex = path.indexOf('upload');
  if (uploadIndex === -1) {
    throw new Error('Cannot identify Cloudinary public ID from image URL');
  }

  const versionIndex = path.findIndex(
    (segment, index) => index > uploadIndex && /^v\d+$/.test(segment)
  );
  const publicIdSegments = path.slice(versionIndex === -1 ? uploadIndex + 1 : versionIndex + 1);
  const lastSegment = publicIdSegments[publicIdSegments.length - 1];
  if (!lastSegment) {
    throw new Error('Cloudinary image URL does not contain a public ID');
  }
  publicIdSegments[publicIdSegments.length - 1] = lastSegment.replace(/\.[^.]+$/, '');
  return publicIdSegments.map(decodeURIComponent).join('/');
}

export async function uploadImage(file: File): Promise<{ secure_url: string; public_id: string }> {
  const config = cloudinary.config();
  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    throw new Error('Cloudinary is not configured');
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      {
        folder: 'meridian',
        resource_type: 'image',
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Upload failed'));
          return;
        }
        resolve({ secure_url: result.secure_url, public_id: result.public_id });
      }
    ).end(buffer);
  });
}

export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(getPublicId(publicId));
}

export default cloudinary;
