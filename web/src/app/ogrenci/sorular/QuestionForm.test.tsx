import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tr } from '@/strings/tr';

const sendQuestion = vi.fn();
const reencodePhoto = vi.fn();

vi.mock('./actions', () => ({ sendQuestion: (...args: unknown[]) => sendQuestion(...args) }));
vi.mock('@/lib/photo-reencode', () => ({ reencodePhoto: (...args: unknown[]) => reencodePhoto(...args) }));

const { prepareAndSend } = await import('./QuestionForm');

const original = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe1])], 'Elif okul.jpg', { type: 'image/jpeg' });
const cleaned = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xdb])], 'soru.jpg', { type: 'image/jpeg' });

describe('soru formu: yüklemeden önce fotoğrafı hazırlama', () => {
  beforeEach(() => {
    sendQuestion.mockReset().mockResolvedValue({ sent: true });
    reencodePhoto.mockReset().mockResolvedValue(cleaned);
  });

  it('sunucuya özgün dosya yerine yeniden kodlanmış fotoğrafı gönderir', async () => {
    const data = new FormData();
    data.set('photo', original);
    data.set('note', 'not');
    await expect(prepareAndSend(null, data)).resolves.toEqual({ sent: true });

    expect(reencodePhoto).toHaveBeenCalledWith(original);
    const sent = sendQuestion.mock.calls[0]?.[1] as FormData;
    const photo = sent.get('photo') as File;
    expect(photo.name).toBe('soru.jpg');
    expect(new Uint8Array(await photo.arrayBuffer())).toEqual(new Uint8Array([0xff, 0xd8, 0xff, 0xdb]));
    expect(sent.get('note')).toBe('not');
  });

  it('fotoğraf açılamazsa hiçbir şey gönderilmez ve alanda hata gösterilir', async () => {
    reencodePhoto.mockRejectedValue(new Error('bozuk'));
    const data = new FormData();
    data.set('photo', original);
    await expect(prepareAndSend(null, data)).resolves.toEqual({
      fieldErrors: { photo: tr.studentQuestions.errors.photoUnreadable },
    });
    expect(sendQuestion).not.toHaveBeenCalled();
  });

  it('fotoğraf seçilmemişse form olduğu gibi gider (hatayı sunucu verir)', async () => {
    const data = new FormData();
    data.set('photo', new File([], ''));
    await prepareAndSend(null, data);
    expect(reencodePhoto).not.toHaveBeenCalled();
    expect(sendQuestion).toHaveBeenCalledWith(null, data);
  });
});
