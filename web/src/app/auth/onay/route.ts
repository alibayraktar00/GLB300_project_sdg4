import { NextResponse, type NextRequest } from 'next/server';

import { confirmEmailLink } from '@/server/email-confirm';

/**
 * E-postadaki doğrulama bağlantısının döndüğü adres. Doğrulama başarılıysa oturum açılır ve veli paneline gidilir;
 * değilse girişe dönülür. Yönlendirme adresi sabittir: istekten gelen bir "sonraki adres" kullanılmaz (açık
 * yönlendirme olmasın).
 */
export async function GET(request: NextRequest) {
  const ok = await confirmEmailLink(request.nextUrl.searchParams);
  return NextResponse.redirect(new URL(ok ? '/veli/panel' : '/giris?onay=hata', request.url));
}
