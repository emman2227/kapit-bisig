import fs from 'fs';
import path from 'path';

export const VERIFICATION_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const VERIFICATION_IMAGE_PUBLIC_BASE_PATH = '/uploads/resident-verification';

function getLegacyUploadDir(): string | null {
  const configured = process.env.VERIFICATION_IMAGE_UPLOAD_DIR?.trim();
  return configured ? path.resolve(configured) : null;
}

function parseDataUrl(input: string): { mime: string; base64: string } | null {
  const match = input.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mime: match[1], base64: match[2] };
}

function getMimeFromFileName(fileName: string): string {
  switch (path.extname(fileName).toLowerCase()) {
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.jpeg':
    case '.jpg':
    default:
      return 'image/jpeg';
  }
}

/**
 * Validate base64 data-url verification images and return the data URL directly
 * for MongoDB storage without writing sensitive files inside the package.
 * If value is already a non-base64 reference, it is returned unchanged.
 */
export function persistVerificationImage(
  value: string,
  _prefix: string,
  maxBytes: number = VERIFICATION_IMAGE_MAX_BYTES,
): string {
  const raw = String(value || '').trim();
  const parsed = parseDataUrl(raw);
  if (!parsed) {
    return raw;
  }

  const buffer = Buffer.from(parsed.base64, 'base64');
  if (buffer.length > maxBytes) {
    throw new Error(`Verification image exceeds the maximum size of ${Math.floor(maxBytes / (1024 * 1024))}MB.`);
  }

  return raw;
}

/**
 * Resolve a stored verification-image reference for an authenticated API
 * response. Data URLs are returned directly; legacy file-backed references
 * are resolved only when VERIFICATION_IMAGE_UPLOAD_DIR is explicitly set
 * outside the package.
 */
export function readVerificationImageAsDataUrl(value: string | undefined): string {
  const raw = String(value || '').trim();
  if (!raw || raw.startsWith('data:image')) {
    return raw;
  }

  if (!raw.startsWith(`${VERIFICATION_IMAGE_PUBLIC_BASE_PATH}/`)) {
    return raw;
  }

  const legacyUploadDir = getLegacyUploadDir();
  if (!legacyUploadDir) {
    return '';
  }

  const fileName = path.basename(raw);
  const absolutePath = path.join(legacyUploadDir, fileName);
  if (!fs.existsSync(absolutePath) || !fs.statSync(absolutePath).isFile()) {
    return '';
  }

  const base64 = fs.readFileSync(absolutePath).toString('base64');
  return `data:${getMimeFromFileName(fileName)};base64,${base64}`;
}
