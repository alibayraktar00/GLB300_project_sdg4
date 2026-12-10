import { describe, expect, it } from 'vitest';

import { tr } from '@/strings/tr';

import { checkNote, checkPhoto, MAX_PHOTO_BYTES, PHOTO_ACCEPT, sniffPhotoType } from './question-photo';

const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const WEBP = [0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50];

function file(head: number[], type: string, size = 1024): File {
  const bytes = new Uint8Array(size);
  bytes.set(head.slice(0, size));
  return new File([bytes], 'foto', { type });
}

const errors = tr.studentQuestions.errors;

describe('soru fotoğrafı denetimi', () => {
  it('JPEG, PNG ve WebP kabul edilir; uzantı türe göre seçilir', async () => {
    await expect(checkPhoto(file(JPEG, 'image/jpeg'))).resolves.toEqual({ ok: true, type: 'image/jpeg', extension: 'jpg' });
    await expect(checkPhoto(file(PNG, 'image/png'))).resolves.toEqual({ ok: true, type: 'image/png', extension: 'png' });
    await expect(checkPhoto(file(WEBP, 'image/webp'))).resolves.toEqual({ ok: true, type: 'image/webp', extension: 'webp' });
  });

  it('fotoğraf seçilmemişse ya da dosya boşsa reddedilir', async () => {
    await expect(checkPhoto(null)).resolves.toEqual({ ok: false, error: errors.photoRequired });
    await expect(checkPhoto('metin')).resolves.toEqual({ ok: false, error: errors.photoRequired });
    await expect(checkPhoto(new File([], 'bos.jpg', { type: 'image/jpeg' }))).resolves.toEqual({
      ok: false,
      error: errors.photoRequired,
    });
  });

  it('3,5 MB tam sınırdır; bir bayt fazlası reddedilir', async () => {
    expect(MAX_PHOTO_BYTES).toBe(3.5 * 1024 * 1024);
    await expect(checkPhoto(file(JPEG, 'image/jpeg', MAX_PHOTO_BYTES))).resolves.toMatchObject({ ok: true });
    await expect(checkPhoto(file(JPEG, 'image/jpeg', MAX_PHOTO_BYTES + 1))).resolves.toEqual({
      ok: false,
      error: errors.photoTooLarge,
    });
  });

  it('başka türler (GIF, HEIC, PDF, SVG) reddedilir', async () => {
    for (const type of ['image/gif', 'image/heic', 'application/pdf', 'image/svg+xml', '']) {
      await expect(checkPhoto(file(JPEG, type))).resolves.toEqual({ ok: false, error: errors.photoType });
    }
  });

  it('bildirilen tür içerikle uyuşmazsa reddedilir', async () => {
    await expect(checkPhoto(file(PNG, 'image/jpeg'))).resolves.toEqual({ ok: false, error: errors.photoType });
    const html = Array.from(new TextEncoder().encode('<html><script>'));
    await expect(checkPhoto(file(html, 'image/png'))).resolves.toEqual({ ok: false, error: errors.photoType });
  });

  it('ilk baytlardan türü tanır', () => {
    expect(sniffPhotoType(new Uint8Array(JPEG))).toBe('image/jpeg');
    expect(sniffPhotoType(new Uint8Array(PNG))).toBe('image/png');
    expect(sniffPhotoType(new Uint8Array(WEBP))).toBe('image/webp');
    // RIFF ama WebP değil (ör. WAV ses dosyası).
    expect(sniffPhotoType(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]))).toBeNull();
    expect(sniffPhotoType(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });

  it('dosya seçicinin kabul ettiği türler kovanınkilerle aynıdır', () => {
    expect(PHOTO_ACCEPT).toBe('image/jpeg,image/png,image/webp');
  });
});

describe('soru notu denetimi', () => {
  it('not isteğe bağlıdır; boşluklar kırpılır, boşsa null', () => {
    expect(checkNote(null)).toEqual({ ok: true, note: null });
    expect(checkNote('   ')).toEqual({ ok: true, note: null });
    expect(checkNote('  3. adımda takıldım ')).toEqual({ ok: true, note: '3. adımda takıldım' });
  });

  it('en çok 500 karakter; karakterler veritabanı gibi sayılır', () => {
    expect(checkNote('a'.repeat(500))).toMatchObject({ ok: true });
    expect(checkNote('a'.repeat(501))).toEqual({ ok: false, error: errors.noteTooLong });
    // Emoji JavaScript'te iki birimdir ama veritabanında bir karakterdir.
    expect(checkNote('😀'.repeat(500))).toMatchObject({ ok: true });
  });
});
