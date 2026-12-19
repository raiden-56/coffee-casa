import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../env.js';
import { randomToken } from './util.js';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
const useCloudinary = Boolean(env.CLOUDINARY_URL);
if (useCloudinary) cloudinary.config({ secure: true }); // reads CLOUDINARY_URL

export type StoredImage = { url: string; width: number; height: number };

/** Normalises any uploaded image to an optimised WebP (max 2000px) and stores it. */
export async function storeImage(buffer: Buffer): Promise<StoredImage> {
  const pipeline = sharp(buffer, { failOn: 'error' }).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true });
  const { data, info } = await pipeline.webp({ quality: 80 }).toBuffer({ resolveWithObject: true });

  if (useCloudinary) {
    const result = await new Promise<{ secure_url: string; width: number; height: number }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: env.CLOUDINARY_FOLDER, resource_type: 'image', format: 'webp' }, (err, res) =>
          err || !res ? reject(err) : resolve(res as never),
        )
        .end(data);
    });
    return { url: result.secure_url, width: result.width, height: result.height };
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomToken(6)}.webp`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), data);
  return { url: `/uploads/${name}`, width: info.width, height: info.height };
}

/** Best-effort removal of a locally stored file when its record is deleted. */
export async function removeLocalImage(url: string | null | undefined) {
  if (!url || !url.startsWith('/uploads/')) return;
  const file = path.join(UPLOAD_DIR, path.basename(url));
  await fs.unlink(file).catch(() => {});
}
