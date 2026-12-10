/**
 * Soru fotoğrafını yüklemeden önce tarayıcıda yeniden kodlar (docs/kvkk-veri.md):
 *
 *   - Fotoğraf bir tuvale (canvas) çizilip JPEG olarak yeniden üretilir. Tuval yalnızca pikselleri taşır: EXIF
 *     bilgilerinin hepsi (konum/GPS, cihaz, tarih) yeni dosyada yoktur.
 *   - En uzun kenar en çok 1600 piksel olur (asla büyütülmez). Dosya birkaç yüz KB'a iner, Vercel'in istek
 *     sınırının (4,5 MB) çok altında kalır.
 *   - EXIF yönü (telefonun yan tutulması) çizerken uygulanır; fotoğraf yan ya da ters görünmez.
 *
 * Sunucu yine türü (ilk baytlar) ve boyutu denetler (src/lib/question-photo.ts); bu adım onun yerine geçmez.
 */

export const MAX_PHOTO_SIDE = 1600;
export const JPEG_QUALITY = 0.85;

/** En uzun kenarı `max` olacak şekilde küçültülmüş boyut. Küçük fotoğraf olduğu gibi kalır. */
export function fitWithin(width: number, height: number, max = MAX_PHOTO_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

type Drawable = { source: CanvasImageSource; width: number; height: number; release: () => void };

/**
 * Fotoğrafı EXIF yönü uygulanmış olarak açar. Önce `createImageBitmap(…, { imageOrientation: 'from-image' })`;
 * bu seçeneği tanımayan eski tarayıcılarda `<img>` (modern tarayıcılar `<img>`'de EXIF yönünü kendiliğinden uygular).
 */
async function decode(file: Blob): Promise<Drawable> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // Aşağıdaki <img> yoluyla denenir.
    }
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  return {
    source: image,
    width: image.naturalWidth,
    height: image.naturalHeight,
    release: () => URL.revokeObjectURL(url),
  };
}

/**
 * Fotoğrafı yeniden kodlar ve EXIF'siz, en çok 1600 px'lik bir JPEG döndürür. Açılamayan ya da çizilemeyen
 * dosyada hata fırlatır (form "fotoğraf okunamadı" der; özgün dosya hiçbir zaman gönderilmez).
 */
export async function reencodePhoto(file: Blob): Promise<File> {
  const image = await decode(file);
  try {
    if (image.width < 1 || image.height < 1) throw new Error('Fotoğrafın boyutu okunamadı.');
    const { width, height } = fitWithin(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Tuval kullanılamıyor.');
    // Saydam PNG/WebP JPEG'de siyaha dönmesin.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image.source, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!blob || blob.type !== 'image/jpeg') throw new Error('Fotoğraf JPEG olarak kaydedilemedi.');
    return new File([blob], 'soru.jpg', { type: 'image/jpeg' });
  } finally {
    image.release();
  }
}
