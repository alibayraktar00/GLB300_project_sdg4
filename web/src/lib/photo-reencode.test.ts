import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fitWithin, JPEG_QUALITY, MAX_PHOTO_SIDE, reencodePhoto } from './photo-reencode';

describe('fitWithin', () => {
  it('en uzun kenarı 1600 px yapar, oranı korur', () => {
    expect(MAX_PHOTO_SIDE).toBe(1600);
    expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(5000, 5000)).toEqual({ width: 1600, height: 1600 });
  });

  it('küçük fotoğrafı asla büyütmez', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1600, 900)).toEqual({ width: 1600, height: 900 });
  });

  it('çok ince fotoğrafta kenar sıfıra inmez', () => {
    expect(fitWithin(20000, 3)).toEqual({ width: 1600, height: 1 });
  });
});

describe('reencodePhoto', () => {
  const drawImage = vi.fn();
  const fillRect = vi.fn();
  const close = vi.fn();
  const createImageBitmap = vi.fn();
  let canvas: { width: number; height: number };
  let output: Blob | null;
  let toBlob: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    output = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xdb])], { type: 'image/jpeg' });
    createImageBitmap.mockReset().mockResolvedValue({ width: 3024, height: 4032, close });
    vi.stubGlobal('createImageBitmap', createImageBitmap);
    toBlob = vi.fn((callback: BlobCallback) => callback(output));
    const fakeCanvas = { width: 0, height: 0, getContext: () => ({ drawImage, fillRect, fillStyle: '' }), toBlob };
    canvas = fakeCanvas;
    const createElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) =>
      tag === 'canvas' ? fakeCanvas : createElement(tag)) as typeof document.createElement);
    drawImage.mockReset();
    close.mockReset();
  });

  afterEach(() => vi.unstubAllGlobals());

  const original = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe1])], 'IMG_1234.jpg', { type: 'image/jpeg' });

  it('fotoğrafı EXIF yönüyle açar, 1600 px\'e küçültür ve JPEG olarak yeniden üretir', async () => {
    const file = original();
    const result = await reencodePhoto(file);

    expect(createImageBitmap).toHaveBeenCalledWith(file, { imageOrientation: 'from-image' });
    expect(canvas).toMatchObject({ width: 1200, height: 1600 });
    expect(drawImage).toHaveBeenCalledWith(expect.objectContaining({ width: 3024 }), 0, 0, 1200, 1600);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', JPEG_QUALITY);
    expect(JPEG_QUALITY).toBe(0.85);

    // Sonuç tuvalden gelen yeni dosyadır: özgün baytlar (EXIF dahil) ve dosya adı taşınmaz.
    expect(result).toBeInstanceOf(File);
    expect(result.type).toBe('image/jpeg');
    expect(result.name).toBe('soru.jpg');
    expect(new Uint8Array(await result.arrayBuffer())).toEqual(new Uint8Array([0xff, 0xd8, 0xff, 0xdb]));
    expect(close).toHaveBeenCalled();
  });

  it('küçük fotoğrafı büyütmez', async () => {
    createImageBitmap.mockResolvedValue({ width: 640, height: 480, close });
    await reencodePhoto(original());
    expect(canvas).toMatchObject({ width: 640, height: 480 });
  });

  it('tarayıcı JPEG üretemezse hata verir (özgün dosya kullanılmaz)', async () => {
    output = null;
    await expect(reencodePhoto(original())).rejects.toThrow();
    output = new Blob([new Uint8Array([0x89, 0x50])], { type: 'image/png' });
    await expect(reencodePhoto(original())).rejects.toThrow();
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('fotoğraf açılamazsa hata verir', async () => {
    createImageBitmap.mockRejectedValue(new DOMException('bozuk', 'InvalidStateError'));
    // jsdom'da <img>.decode ve URL.createObjectURL yok: yalnızca bu test için tanımlanır.
    const decode = vi.fn().mockRejectedValue(new DOMException('bozuk', 'EncodingError'));
    const revokeObjectURL = vi.fn();
    Object.defineProperty(HTMLImageElement.prototype, 'decode', { value: decode, configurable: true });
    Object.defineProperty(URL, 'createObjectURL', { value: () => 'blob:x', configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
    try {
      await expect(reencodePhoto(original())).rejects.toThrow();
      expect(decode).toHaveBeenCalled();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:x');
      expect(drawImage).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
      Reflect.deleteProperty(URL, 'createObjectURL');
      Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });
});
