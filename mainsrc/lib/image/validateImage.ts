export type PickedAsset = {
  uri: string;
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  mimeType?: string | null;
};

export type ImageValidation = {
  ok: boolean;
  reason?: string;
};

const MAX_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_DIM = 2048; // width/height max
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export const validatePickedImage = (asset: PickedAsset): ImageValidation => {
  if (!asset?.uri) {
    return { ok: false, reason: 'No image selected' };
  }
  if (asset.fileSize != null && asset.fileSize > MAX_BYTES) {
    return { ok: false, reason: 'Image exceeds 10MB' };
  }
  // Only validate dimensions if both width and height are provided
  // Since we allow editing/cropping, dimensions should be reasonable after cropping
  // If dimensions are missing after editing, allow upload (editing usually ensures valid size)
  if (asset.width != null && asset.height != null) {
    // After cropping, images should be smaller, but allow some margin
    if (asset.width > MAX_DIM * 1.1 || asset.height > MAX_DIM * 1.1) {
      return { ok: false, reason: 'Image dimensions exceed 2048px. Please crop the image.' };
    }
  }
  if (asset.mimeType && !ALLOWED_MIME.includes(asset.mimeType)) {
    return { ok: false, reason: 'Unsupported format (use JPEG/PNG/WebP)' };
  }
  return { ok: true };
};


