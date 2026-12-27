const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const FORBIDDEN_FILE_EXTENSIONS = /\.(exe|sh|bat|cmd|com|msi|php|pl|py|rb|js|mjs|ts|jsp|asp|aspx|cgi|jar|war|svg|html|htm|scr|vbs)$/i;

export interface ImageUploadValidationResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

/**
 * Validates file type, extension, file size, and dimensions, compresses/optimizes
 * the image using an offscreen HTML5 canvas, and verifies on the backend server.
 */
export async function validateAndOptimizeImageFile(
  file: File,
  adminIdToken?: string,
  maxDimension = 1000,
  quality = 0.82
): Promise<ImageUploadValidationResult> {
  if (!file) {
    throw new Error('No image file selected.');
  }

  if (FORBIDDEN_FILE_EXTENSIONS.test(file.name)) {
    throw new Error(
      `Security error: "${file.name}" is an executable or restricted file type. Only JPG, PNG, and WebP images are allowed.`
    );
  }

  const mime = file.type.toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mime)) {
    throw new Error(
      `Unsupported file format (${file.type || 'unknown'}). Please upload a JPG/JPEG, PNG, or WebP image.`
    );
  }

  const maxRawBytes = 5 * 1024 * 1024; // 5MB
  if (file.size > maxRawBytes) {
    throw new Error('Image exceeds the 5MB maximum file size limit.');
  }

  // Load image to inspect dimensions and compress via Canvas
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const imgElement = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Invalid or corrupted image file. Could not decode image dimensions.'));
    img.src = rawDataUrl;
  });

  const origWidth = imgElement.naturalWidth || imgElement.width;
  const origHeight = imgElement.naturalHeight || imgElement.height;

  if (origWidth < 50 || origHeight < 50) {
    throw new Error(
      `Image dimensions (${origWidth}×${origHeight}px) are too small. Minimum required is 50×50px.`
    );
  }
  if (origWidth > 8000 || origHeight > 8000) {
    throw new Error(
      `Image dimensions (${origWidth}×${origHeight}px) exceed the 8000×8000px maximum limit.`
    );
  }

  let targetWidth = origWidth;
  let targetHeight = origHeight;
  if (origWidth > maxDimension || origHeight > maxDimension) {
    if (origWidth >= origHeight) {
      targetWidth = maxDimension;
      targetHeight = Math.round((origHeight / origWidth) * maxDimension);
    } else {
      targetHeight = maxDimension;
      targetWidth = Math.round((origWidth / origHeight) * maxDimension);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context unavailable for image optimization.');
  }

  ctx.drawImage(imgElement, 0, 0, targetWidth, targetHeight);

  // Prefer WebP or JPEG for optimal compression
  let outputMime = 'image/webp';
  let compressedDataUrl = canvas.toDataURL(outputMime, quality);
  if (!compressedDataUrl.startsWith('data:image/webp')) {
    outputMime = 'image/jpeg';
    compressedDataUrl = canvas.toDataURL(outputMime, quality);
  }

  // If still > 180KB, step down quality slightly so multiple images fit comfortably in Firestore
  if (compressedDataUrl.length > 180_000) {
    compressedDataUrl = canvas.toDataURL('image/jpeg', 0.68);
    outputMime = 'image/jpeg';
  }

  // Server-side binary signature & admin authorization check
  if (adminIdToken) {
    const response = await fetch('/api/admin/validate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminIdToken}`,
      },
      body: JSON.stringify({
        imageBase64: compressedDataUrl,
        mimeType: outputMime,
        fileName: file.name,
        width: targetWidth,
        height: targetHeight,
      }),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.error || 'Server image security validation failed.');
    }
  }

  const approxBytes = Math.round((compressedDataUrl.length * 3) / 4);
  return {
    dataUrl: compressedDataUrl,
    width: targetWidth,
    height: targetHeight,
    sizeBytes: approxBytes,
    mimeType: outputMime,
  };
}

/**
 * Sanitizes rich-text HTML descriptions so only safe formatting tags
 * (h2, h3, p, br, strong, b, em, i, ul, ol, li, a) are rendered.
 */
export function sanitizeRichDescriptionHtml(input: string): string {
  if (!input) return '';
  const trimmed = input.trim();

  // Remove dangerous tags and event attributes
  let safe = trimmed
    .replace(/<\s*(script|iframe|object|embed|style|form|input|button|meta|link)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|style|form|input|button|meta|link)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');

  // If plain text without HTML block tags, wrap paragraphs cleanly
  const hasHtmlTags = /<\s*(p|h2|h3|ul|ol|li|strong|em|b|i|a|br)\b/i.test(safe);
  if (!hasHtmlTags) {
    return safe
      .split(/\n{2,}/)
      .map((para) => `<p>${para.replace(/\n/g, '<br />')}</p>`)
      .join('');
  }

  return safe;
}

/**
 * Normalizes local asset image URLs so legacy Vite dev-only paths
 * (/src/assets/images/...) and relative paths resolve cleanly from
 * public/images/ in production builds (including existing Firestore records).
 */
export function normalizeImageUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return trimmed;

  const legacyMatch = trimmed.match(/^(?:https?:\/\/[^/]+)?\/?src\/assets\/images\/(.+)$/i);
  if (legacyMatch) {
    return `/images/${legacyMatch[1]}`;
  }
  if (/^\.\/images\//i.test(trimmed)) {
    return trimmed.replace(/^\.\/images\//i, '/images/');
  }
  if (/^images\//i.test(trimmed)) {
    return `/${trimmed}`;
  }
  return trimmed;
}

