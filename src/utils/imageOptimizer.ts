/**
 * Compresses and resizes user-uploaded images client-side so they fit comfortably
 * inside Firestore documents alongside HTML/CSS/JS while looking crisp on landing pages.
 */
export async function optimizeImageFile(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {}
): Promise<string> {
  const maxWidth = options.maxWidth ?? 1100;
  const maxHeight = options.maxHeight ?? 900;
  const quality = options.quality ?? 0.78;

  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files (PNG, JPG, WebP, GIF) are supported.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  // Load into an Image element to resize/compress via canvas
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode uploaded image.'));
    image.src = dataUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return dataUrl;
  }
  ctx.drawImage(img, 0, 0, width, height);

  // Prefer WebP for compact storage, fallback to JPEG
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp') && webp.length < dataUrl.length) {
    return webp;
  }
  const jpeg = canvas.toDataURL('image/jpeg', quality);
  return jpeg.length < dataUrl.length ? jpeg : dataUrl;
}

/**
 * Generates a lightweight SVG data-URI thumbnail representing the landing page
 * when no custom hero image was uploaded.
 */
export function buildGeneratedThumbnailSvg(
  offerName: string,
  category: string,
  primaryColor: string,
  secondaryColor: string,
  backgroundColor: string
): string {
  const safeTitle = (offerName || 'AI Landing Page')
    .replace(/[<>&"']/g, '')
    .slice(0, 32);
  const safeCat = (category || 'Offer').replace(/[<>&"']/g, '').slice(0, 24);
  const p = /^#[0-9a-fA-F]{3,8}$/.test(primaryColor) ? primaryColor : '#f97316';
  const s = /^#[0-9a-fA-F]{3,8}$/.test(secondaryColor) ? secondaryColor : '#8b5cf6';
  const bg = /^#[0-9a-fA-F]{3,8}$/.test(backgroundColor) ? backgroundColor : '#0b1326';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${s}" stop-opacity="0.9"/>
      </linearGradient>
    </defs>
    <rect width="480" height="300" fill="${bg}"/>
    <circle cx="400" cy="40" r="110" fill="${p}" opacity="0.18"/>
    <circle cx="80" cy="260" r="120" fill="${s}" opacity="0.18"/>
    <rect x="28" y="28" width="110" height="24" rx="6" fill="url(#g)" opacity="0.25"/>
    <text x="40" y="44" fill="#ffffff" font-family="sans-serif" font-size="11" font-weight="700">${safeCat}</text>
    <text x="28" y="128" fill="#ffffff" font-family="sans-serif" font-size="24" font-weight="800">${safeTitle}</text>
    <rect x="28" y="150" width="240" height="10" rx="5" fill="#ffffff" opacity="0.22"/>
    <rect x="28" y="168" width="180" height="10" rx="5" fill="#ffffff" opacity="0.14"/>
    <rect x="28" y="202" width="150" height="38" rx="10" fill="url(#g)"/>
    <rect x="310" y="92" width="142" height="148" rx="14" fill="#ffffff" opacity="0.06" stroke="#ffffff" stroke-opacity="0.12"/>
    <rect x="328" y="114" width="106" height="62" rx="8" fill="url(#g)" opacity="0.45"/>
    <rect x="328" y="190" width="84" height="8" rx="4" fill="#ffffff" opacity="0.25"/>
    <rect x="328" y="206" width="60" height="8" rx="4" fill="#ffffff" opacity="0.15"/>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
