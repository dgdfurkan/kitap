#!/usr/bin/env python3
"""Rehberdeki telefon ekranı gösterimlerini ve hareketli çizimleri üretir.

Çalıştır:  python3 araclar/ekranlar.py
Çıktı:     kitaplar/esnaf-yapay-zeka/medya/*.svg

Ekran gösterimi (:::ekran) kuralları:
- Her ekran <g data-sahne="..."> içinde durur; okuyucu adımı hangi ekrandaysa onu gösterir.
- Vurgulanacak bölge data-adim="N" taşır. Bu grubun ve atalarının transform'u olmaz,
  çünkü okuyucu bölgeyi getBBox() ile ölçer.
- Telefon ekranları gece modunda da aydınlık kalır; renkler dosyanın içinde yazılı.

Çizimlerdeki i-cubuk, i-belir, i-ciz, i-nabiz, i-buhar sınıfları okuyucu.css'te tanımlı;
çizim ekrana girince oynarlar.
"""
import os
from xml.sax.saxutils import escape

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDYA = os.path.join(KOK, 'kitaplar', 'esnaf-yapay-zeka', 'medya')
W, H = 300, 600

INK, INK2, INK3 = '#111111', '#4a4a4a', '#8e8e8e'
LINE, BG, BG2, BG3 = '#dbdbdb', '#ffffff', '#efefef', '#e3e3e3'
BLUE, IOS = '#0095f6', '#007aff'
RED, CREAM, YELLOW, BROWN = '#b4351f', '#fff4e6', '#f2c14e', '#6b3b22'
ORANGE, GREEN, DARK = '#d97757', '#2e9b5f', '#2a1d15'

IKONLAR = {
    'ev': 'M4 11l8-6.5 8 6.5M6.5 9.5V20h11V9.5',
    'ara': 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
    'arti_kare': 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 8.5v7M8.5 12h7',
    'reels': 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM4 8.5h16M9 4l2.5 4.5M14.5 4 17 8.5M10.5 11.5v5l4-2.5z',
    'menu': 'M4 7h16M4 12h16M4 17h16',
    'paylas_ios': 'M12 3.5v11M8 7.5l4-4 4 4M7.5 10.5H6v9.5h12v-9.5h-1.5',
    'sol': 'M15 5l-7 7 7 7',
    'sag': 'M9 5l7 7-7 7',
    'kitap': 'M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM17 20h2V7.5',
    'sekmeler': 'M8 8h11v11H8zM5 16V5h11',
    'kalp': 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
    'yorum': 'M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5z',
    'gonder': 'M21 3 10 14M21 3l-7 18-4-7-7-4z',
    'kaydet': 'M6 4h12v17l-6-4.5L6 21z',
    'mikrofon': 'M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
    'yukari': 'M12 19V5M6 11l6-6 6 6',
    'muzik': 'M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    'cikartma': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01',
    'konum': 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    'kisi': 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0',
    'kamera': 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    'tik': 'M5 12.5l4.2 4.2L19 7',
    'grafik': 'M5 20V10M12 20V4M19 20v-7',
    'arti': 'M12 5v14M5 12h14',
    'kilit': 'M6.5 11h11v9h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
    'kopya': 'M9 9h10v11H9zM5 15V4h10',
    'saat': 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    'telefon': 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
    'izgara': 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16',
    'zil': 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
    'arsiv': 'M12 7v5l3 2M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v3.5H8',
    'goz': 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    'kalem': 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
    'kapat': 'M6 6l12 12M18 6 6 18',
    'kalkan': 'M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z',
    'anahtar': 'M14.5 9.5a4.5 4.5 0 1 1-1.3-3.2M14.5 9.5H21v3M18 9.5v2.5',
    'oynat': 'M8 5.5v13l10-6.5z',
    'kirp': 'M7 3v14h14M3 7h14v14',
    'isik': 'M12 3v2M5.6 5.6l1.4 1.4M3 12h2M19 12h2M17 7l1.4-1.4M8.5 15.5a4.5 4.5 0 1 1 7 0c-.8.8-1 1.5-1 2.5h-5c0-1-.2-1.7-1-2.5zM10 21h4',
}


# ---------------------------------------------------------------- temel parçalar

def t(x, y, s, boy=13, renk=INK, kalin=None, hiza=None, ek=''):
    a = ' font-size="%s" fill="%s"' % (boy, renk)
    if kalin:
        a += ' font-weight="%s"' % kalin
    if hiza:
        a += ' text-anchor="%s"' % hiza
    return '<text x="%s" y="%s"%s%s>%s</text>' % (x, y, a, ek, escape(s))


def r(x, y, w, h, renk=BG2, rx=0, ek=''):
    yuvarlak = ' rx="%s"' % rx if rx else ''
    return '<rect x="%s" y="%s" width="%s" height="%s"%s fill="%s"%s/>' % (x, y, w, h, yuvarlak, renk, ek)


def cer(x, y, w, h, renk=LINE, rx=0, kalinlik=1.2, dolgu='none', ek=''):
    yuvarlak = ' rx="%s"' % rx if rx else ''
    return '<rect x="%s" y="%s" width="%s" height="%s"%s fill="%s" stroke="%s" stroke-width="%s"%s/>' % (
        x, y, w, h, yuvarlak, dolgu, renk, kalinlik, ek)


def c(cx, cy, rr, renk=BG2, ek=''):
    return '<circle cx="%s" cy="%s" r="%s" fill="%s"%s/>' % (cx, cy, rr, renk, ek)


def yol(d, renk=INK, kalinlik=2, dolgu='none', ek=''):
    return '<path d="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"%s/>' % (
        d, dolgu, renk, kalinlik, ek)


def ikon(ad, x, y, boy=24, renk=INK, kalinlik=2, dolgu='none'):
    s = boy / 24.0
    return '<g transform="translate(%s %s) scale(%.3f)">%s</g>' % (
        x, y, s, yol(IKONLAR[ad], renk, kalinlik / s if s < 1 else kalinlik, dolgu))


def hedef(n, x, y, w, h, *icerik):
    """Vurgulanacak bölge. Görünmez dikdörtgen bölgenin sınırını belirler."""
    return '<g data-adim="%d"><rect x="%s" y="%s" width="%s" height="%s" fill="transparent"/>%s</g>' % (
        n, x, y, w, h, ''.join(icerik))


def sahne(ad, *icerik):
    return '<g data-sahne="%s">%s</g>' % (ad, ''.join(icerik))


def svg(icerik, gen=W, yuk=H, ek=''):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" '
            'font-family="Atkinson Hyperlegible Next, system-ui, sans-serif"%s>%s</svg>\n') % (gen, yuk, ek, ''.join(icerik))


def yaz(dosya, icerik):
    with open(os.path.join(MEDYA, dosya), 'w', encoding='utf-8') as f:
        f.write(icerik)
    print('yazıldı', dosya, len(icerik), 'bayt')


# ---------------------------------------------------------------- tekrar eden ekran parçaları

def durum(koyu=False):
    renk = BG if koyu else INK
    out = [t(26, 21, '9:41', 12.5, renk, 700)]
    for i, hh in enumerate([4, 6, 8, 10]):
        out.append(r(228 + i * 4.5, 19 - hh, 3, hh, renk, 1))
    out.append(cer(252, 9.5, 22, 11, renk, 3, 1.2))
    out.append(r(254, 11.5, 15, 7, renk, 1.5))
    return ''.join(out)


def zemin(renk=BG):
    return r(0, 0, W, H, renk)


def kase(cx, cy, boy, renk=BG):
    """Dükkanın işareti: buharı tüten çorba kasesi."""
    b = boy / 2.0
    return (yol('M%s %s a%s %s 0 0 0 %s 0z' % (cx - b, cy, b, b * 0.85, boy), renk, boy * 0.08, renk)
            + yol('M%s %s c%s %s %s %s 0 %s' % (cx - b * 0.35, cy - b * 0.25, -b * 0.25, -b * 0.3, b * 0.25, -b * 0.45, -b * 0.75), renk, boy * 0.07)
            + yol('M%s %s c%s %s %s %s 0 %s' % (cx + b * 0.25, cy - b * 0.25, -b * 0.25, -b * 0.3, b * 0.25, -b * 0.45, -b * 0.75), renk, boy * 0.07))


def avatar(cx, cy, rr):
    return c(cx, cy, rr, RED) + kase(cx, cy + rr * 0.12, rr * 1.0)


# Bir hesabın profil resmi her konumda aynı 100 × 100 çizimden ölçeklenir.
FIRIN_AD = 'Mahalle Fırını'
ILK_KULLANICI = 'mahallefirini'
SON_KULLANICI = 'mahallefirini.bostanli'


def ig_resim(hesap, yer, cx, cy, yaricap):
    if hesap == 'firin':
        resim = tabela_dukkan(50, 50, 50, 'FIRIN')
    elif hesap == 'kisisel':
        resim = (c(50, 50, 50, '#c6dbff') + c(50, 37, 23, '#342f46')
                 + c(50, 43, 19, '#ffcfaa') + yol('M30 40Q25 13 52 14Q72 16 72 38Q58 37 45 27Z', '#342f46', 1, '#342f46')
                 + yol('M14 84Q19 65 50 65T86 84Q50 115 14 84Z', '#3556ad', 1, '#3556ad'))
    elif hesap == 'lokanta':
        resim = avatar(50, 50, 50)
    else:
        raise ValueError('Tanımsız Instagram hesabı: ' + hesap)
    return ('<g data-ig-resim="%s" data-yer="%s" transform="translate(%s %s) scale(%s)">%s</g>'
            % (hesap, yer, cx - yaricap, cy - yaricap, yaricap / 50, resim))


def ig_alan(ad, genislik):
    return ' data-ig-alan="%s" data-genislik="%s"' % (ad, genislik)


def ig_alt(hesap, arti=None, profil=None, koyu=False):
    zem, renk = ('#000000', BG) if koyu else (BG, INK)
    out = [r(0, 548, W, 52, zem), r(0, 548, W, 0.6, '#262626' if koyu else LINE)]
    out.append(ikon('ev', 18, 562, 24, renk))
    out.append(ikon('ara', 78, 562, 24, renk))
    arti_ikon = ikon('arti_kare', 138, 562, 24, renk)
    out.append(hedef(arti, 128, 554, 44, 38, arti_ikon) if arti else arti_ikon)
    out.append(ikon('reels', 198, 562, 24, renk))
    pr = ig_resim(hesap, 'menu', 270, 574, 12) + '<circle cx="270" cy="574" r="14" fill="none" stroke="%s" stroke-width="1.5"/>' % renk
    out.append(hedef(profil, 250, 554, 40, 40, pr) if profil else pr)
    return ''.join(out)


def ust_cubuk(baslik, geri=True, sag='', orta=False, koyu=False):
    renk = BG if koyu else INK
    out = []
    if geri:
        out.append(ikon('sol', 10, 44, 24, renk, 2.2))
    if orta:
        out.append(t(150, 62, baslik, 15, renk, 700, 'middle'))
    else:
        out.append(t(42 if geri else 18, 62, baslik, 15.5, renk, 700))
    if sag:
        out.append(sag)
    return ''.join(out)


def satir(y, metin, ikon_ad=None, no=None, renk=INK, sag='', ok=True, kalin=None, yuk=46, cizgi=False, sag_ek=''):
    parcalar = []
    x = 18
    if ikon_ad:
        parcalar.append(ikon(ikon_ad, 16, y + yuk / 2 - 11, 22, renk if renk != BLUE else BLUE))
        x = 52
    parcalar.append(t(x, y + yuk / 2 + 5, metin, 14, renk, kalin))
    if sag:
        parcalar.append(t(268 if ok else 284, y + yuk / 2 + 5, sag, 13, INK2, None, 'end', sag_ek))
    if ok:
        parcalar.append(ikon('sag', 274, y + yuk / 2 - 7, 14, INK3, 2))
    if cizgi:
        parcalar.append(r(x, y + yuk - 0.6, 300 - x, 0.6, LINE))
    s = ''.join(parcalar)
    if no:
        return hedef(no, 6, y + 2, 288, yuk - 4, s)
    return s


def bolum_etiketi(y, metin):
    return t(18, y, metin, 12, INK3, 700)


def mavi_dugme(y, metin, no=None, x=16, gen=268, yuk=44, renk=BLUE):
    s = r(x, y, gen, yuk, renk, 10) + t(x + gen / 2, y + yuk / 2 + 5, metin, 14.5, BG, 700, 'middle')
    return hedef(no, x - 2, y - 2, gen + 4, yuk + 4, s) if no else s


def secim(cx, cy, secili):
    if secili:
        return c(cx, cy, 10, BLUE) + c(cx, cy, 4, BG)
    return '<circle cx="%s" cy="%s" r="9.5" fill="none" stroke="%s" stroke-width="1.6"/>' % (cx, cy, INK3)


def klavye(y0=380):
    out = [r(0, y0, W, H - y0, '#d1d3d9')]
    for sira, (adet, bas) in enumerate([(10, 5), (9, 19.5), (7, 48.5)]):
        y = y0 + 10 + sira * 50
        for i in range(adet):
            out.append(r(bas + i * 29.5, y + 1.2, 25, 40, '#898a8d', 5) + r(bas + i * 29.5, y, 25, 40, BG, 5))
    out.append(r(6, y0 + 110, 36, 40, '#adb1b9', 5))
    out.append(r(258, y0 + 110, 36, 40, '#adb1b9', 5))
    out.append(r(6, y0 + 160, 70, 40, '#adb1b9', 5))
    out.append(r(82, y0 + 160, 136, 40, BG, 5))
    out.append(r(224, y0 + 160, 70, 40, '#adb1b9', 5))
    return ''.join(out)


def kazan(cx, cy, boy, buhar=True):
    """Kaynayan kazan: koyu zemin üstünde."""
    b = boy / 2.0
    out = [
        '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="#8b8f96"/>' % (cx, cy + b * 0.55, b, b * 0.75),
        '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="#b9bdc4"/>' % (cx, cy, b, b * 0.28),
        '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (cx, cy + 1, b * 0.86, b * 0.2, '#f1dfc0'),
    ]
    if buhar:
        for i, dx in enumerate([-0.45, 0, 0.45]):
            x = cx + dx * b
            out.append(yol('M%s %s c%s %s %s %s 0 %s s%s %s 0 %s' % (
                x, cy - b * 0.15, -b * 0.22, -b * 0.2, b * 0.22, -b * 0.42, -b * 0.62, -b * 0.22, -b * 0.42, -b * 0.62),
                'rgba(255,255,255,.85)', boy * 0.05, ek=' class="i-buhar" style="--s:%d"' % i))
    return ''.join(out)


def tabela_dukkan(cx, cy, rr, ad='KADİR USTA'):
    """Profil fotoğrafı: tentesi ve tabelasıyla küçük bir dükkan."""
    out = [c(cx, cy, rr, CREAM)]
    bx, by, bw, bh = cx - rr * 0.62, cy - rr * 0.05, rr * 1.24, rr * 0.7
    out.append(r(bx, by, bw, bh, '#e8d2b0'))
    out.append(r(cx - rr * 0.16, by + bh * 0.3, rr * 0.32, bh * 0.7, BROWN))
    out.append(r(bx + rr * 0.08, by + bh * 0.25, rr * 0.3, rr * 0.28, '#9fc3d9'))
    out.append(r(cx + rr * 0.24, by + bh * 0.25, rr * 0.3, rr * 0.28, '#9fc3d9'))
    serit = rr * 1.36 / 6
    for i in range(6):
        out.append(r(cx - rr * 0.68 + i * serit, by - rr * 0.22, serit, rr * 0.22, RED if i % 2 == 0 else BG))
    out.append(r(cx - rr * 0.55, by - rr * 0.5, rr * 1.1, rr * 0.26, BROWN, 2))
    out.append(t(cx, by - rr * 0.31, ad, rr * 0.17, BG, 800, 'middle'))
    return ''.join(out)


def sohbet_satiri(y, ad, onizleme, zaman, renk):
    return (c(42, y + 30, 22, renk) + ikon('kisi', 32, y + 20, 20, BG, 2)
            + t(76, y + 26, ad, 13.5, INK, 700) + t(76, y + 44, onizleme, 12.5, INK3)
            + t(284, y + 26, zaman, 11.5, INK3, None, 'end'))


# ---------------------------------------------------------------- 1. Ana ekrana ekle (Safari)

def kitaplik_simgesi(x, y, boy):
    with open(os.path.join(KOK, 'public', 'favicon.svg'), encoding='utf-8') as dosya:
        cizim = dosya.read().split('>', 1)[1].split('</svg>')[0]
    return f'<g transform="translate({x} {y}) scale({boy / 100})">{cizim}</g>'


def rehber_sayfasi():
    return ''.join([
        r(0, 36, W, 462, '#faf7ee'), ikon('kaydet', 185, 52, 19, INK),
        t(15, 66, '‹  Kitaplık', 13, INK, 700), t(223, 66, 'Aa', 16, INK, 600), ikon('menu', 258, 50, 22, INK),
        r(0, 80, W, 1, '#dacfb9'), r(0, 80, 24, 1, '#a83e21'),
        t(150, 114, 'Esnafın Yapay Zeka Rehberi', 11.5, '#6a6254', 500, 'middle'),
        t(22, 165, 'Ön söz', 26, INK, 800),
        t(22, 210, 'Her sabah aynı sokaktan geçen', 16, INK),
        t(22, 236, 'biri seni tanır. Fırından ekmeğin', 16, INK),
        t(22, 262, 'ne zaman çıktığını da bilir,', 16, INK),
        t(22, 288, 'terzinin kaçta kapattığını da.', 16, INK),
        t(22, 332, 'Peki ya mahalleye dün taşınan', 16, INK),
        t(22, 358, 'biri seni nasıl bulacak?', 16, INK),
        ikon('sol', 44, 453, 24, INK), t(150, 471, 'Sayfa 2', 14, INK2, 500, 'middle'),
        ikon('sag', 232, 453, 24, INK),
    ])


def safari_alt(paylas_no=None):
    paylas = ikon('paylas_ios', 138, 553, 25, IOS, 2)
    return ''.join([
        r(0, 498, W, 102, '#f7f7f7'), r(0, 498, W, 0.6, LINE),
        r(14, 506, 272, 36, '#e7e7ea', 12),
        t(32, 529, 'AA', 12, INK, 700), ikon('kilit', 112, 516, 14, INK3, 2),
        t(130, 529, 'ornek.com', 13.5, INK), yol('M262 518a6.5 6.5 0 1 1-2 -2M262 512v5h-5', INK, 1.6),
        ikon('sol', 18, 554, 24, IOS, 2.2), ikon('sag', 76, 554, 24, '#c4c4c6', 2.2),
        hedef(paylas_no, 128, 548, 46, 38, paylas) if paylas_no else paylas,
        ikon('kitap', 196, 554, 24, IOS, 2), ikon('sekmeler', 252, 554, 24, IOS, 2),
    ])


def chrome_ekle():
    cubuk = [r(12, 32, 228, 36, '#e9effa', 18), ikon('kilit', 24, 40, 18, INK),
             t(50, 55, 'ornek.com', 14), *[c(272, y, 2.4, INK) for y in [43, 50, 57]]]
    kitap = ''.join([zemin(), durum(), r(0, 74, W, 526, '#faf7ee'), *cubuk,
                     '<g transform="translate(0 44)">', rehber_sayfasi(), '</g>'])
    a = sahne('a', kitap, hedef(1, 256, 32, 32, 36))
    b = sahne('b', kitap, r(0, 0, W, H, 'rgba(0,0,0,.28)'), r(50, 32, 240, 418, BG, 18),
              *[ikon(simge, 63, 58 + i * 52, 22, INK) + t(97, 75 + i * 52, ad, 14)
                for i, (simge, ad) in enumerate([('arti', 'Yeni sekme'), ('saat', 'Geçmiş'),
                    ('kaydet', 'Yer işaretleri'), ('ara', 'Sayfada bul'), ('paylas_ios', 'Paylaş'),
                    ('arti_kare', 'Ana ekrana ekle'), ('kisi', 'Ayarlar')])],
              hedef(2, 59, 307, 218, 43))
    d = sahne('c', kitap, r(0, 0, W, H, 'rgba(0,0,0,.4)'), r(13, 200, 274, 170, BG, 18),
              t(35, 237, 'Ana ekrana ekle', 18, INK, 650), kitaplik_simgesi(36, 255, 42),
              t(92, 282, 'Kitaplık', 16), t(36, 343, 'İptal', 14, INK2),
              hedef(3, 108, 316, 158, 40, t(187, 343, 'Kısayol oluştur', 16, '#164fa5', 650, 'middle')))
    masa = sahne('d', zemin('#234b59'), durum(True), t(150, 135, '09:41', 50, BG, 500, 'middle'),
                 hedef(4, 27, 280, 66, 80, kitaplik_simgesi(34, 282, 52), t(60, 352, 'Kitaplık', 12, BG, 600, 'middle')),
                 r(95, 580, 110, 4, BG, 2))
    yaz('chrome-ekle.svg', svg([a, b, d, masa]))


def ana_ekran():
    a = sahne('a', zemin(), durum(), rehber_sayfasi(), safari_alt(1))

    satirlar = ['Kopyala', 'Okuma Listesine Ekle', 'Yer İşareti Ekle', 'Ana Ekrana Ekle', 'Sayfada Bul']
    ikonlar = ['kopya', 'gozluk', 'kitap', 'arti_kare', 'ara']
    liste = [r(16, 318, 268, len(satirlar) * 44, BG, 12)]
    for i, metin in enumerate(satirlar):
        y = 318 + i * 44
        parca = t(32, y + 27, metin, 14, INK) + (ikon(ikonlar[i], 252, y + 11, 22, INK, 1.8) if ikonlar[i] in IKONLAR else
                                                 yol('M252 %s h22M252 %s h14' % (y + 18, y + 26), INK, 1.8))
        if i:
            liste.append(r(32, y, 252, 0.6, LINE))
        liste.append(hedef(2, 16, y, 268, 44, parca) if metin == 'Ana Ekrana Ekle' else parca)
    uygulamalar = [('Mesajlar', GREEN), ('Mail', IOS), ('Notlar', YELLOW), ('Diğer', BG3)]
    b = sahne('b', zemin(), durum(), rehber_sayfasi(), safari_alt(), r(0, 0, W, H, 'rgba(0,0,0,.35)'),
              r(0, 150, W, 460, '#f2f2f7', 16), r(135, 158, 30, 5, '#c7c7cc', 2.5),
              kitaplik_simgesi(20, 176, 40),
              t(72, 192, 'Kitaplık', 14, INK, 700), t(72, 210, 'ornek.com', 12, INK3),
              c(266, 190, 13, '#e3e3e8'), ikon('kapat', 259, 183, 14, INK3, 2.4),
              ''.join(c(50 + i * 66, 256, 24, renk) + t(50 + i * 66, 298, ad, 10.5, INK2, None, 'middle')
                      for i, (ad, renk) in enumerate(uygulamalar)),
              ''.join(liste))

    c_ = sahne('c', zemin('#f2f2f7'), durum(),
               t(18, 66, 'Vazgeç', 14.5, IOS), t(150, 66, 'Ana Ekrana Ekle', 14.5, INK, 700, 'middle'),
               hedef(3, 236, 44, 56, 32, t(282, 66, 'Ekle', 14.5, IOS, 700, 'end')),
               r(16, 92, 268, 100, BG, 12), kitaplik_simgesi(30, 110, 64),
               t(110, 132, 'Kitaplık', 15.5, INK), r(110, 142, 160, 0.8, LINE), t(110, 166, 'ornek.com', 12, INK3),
               t(24, 216, 'Bu web sitesine hızlıca erişmek için ana', 11.5, INK3),
               t(24, 232, 'ekranınıza bir simge eklenecek.', 11.5, INK3),
               klavye(372))

    simgeler = ['Takvim', 'Fotoğraflar', 'Kamera', 'Notlar', 'Saat', 'Hava', 'Haritalar', 'Ayarlar',
                'Mesajlar', 'Telefon', 'Müzik', 'Hesap M.']
    izgara = []
    for i, ad in enumerate(simgeler):
        x, y = 22 + (i % 4) * 68, 54 + (i // 4) * 84
        izgara.append(r(x, y, 52, 52, 'rgba(255,255,255,.32)', 13) + t(x + 26, y + 68, ad, 10.5, BG, None, 'middle'))
    rehber = (kitaplik_simgesi(22, 306, 52) + t(48, 374, 'Kitaplık', 10.5, BG, 700, 'middle'))
    d = sahne('d', '<defs><linearGradient id="ae-duvar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f4a75"/>'
                   '<stop offset="1" stop-color="#d98c6a"/></linearGradient></defs>',
              r(0, 0, W, H, 'url(#ae-duvar)'), durum(True), ''.join(izgara),
              hedef(4, 14, 298, 68, 86, rehber),
              c(138, 500, 3.2, BG), c(150, 500, 3.2, 'rgba(255,255,255,.45)'), c(162, 500, 3.2, 'rgba(255,255,255,.45)'),
              r(12, 518, 276, 72, 'rgba(255,255,255,.28)', 26),
              ''.join(r(28 + i * 68, 528, 52, 52, ['#5cc96b', '#4a8ff7', '#f5f5f5', '#ff9f43'][i], 13) for i in range(4)))
    yaz('ana-ekran.svg', svg([a, b, c_, d]))


# ---------------------------------------------------------------- Gemini

def gemini():
    """Sadeleştirilmiş ekranlar. Her durakta tek bir işlem vurgulanır."""
    mavi, soluk = '#174986', '#e6effe'
    bas = zemin('#f7f9ff') + durum()
    menu = hedef(1, 12, 42, 40, 40, r(12, 42, 40, 40, BG, 16), ikon('menu', 19, 49, 26))
    acilis = sahne('basla', bas, menu, t(68, 69, 'Gemini', 21, INK, 750),
                   t(26, 242, 'Merhaba', 27, mavi, 800), t(26, 275, 'Bugün ne yapalım?', 21, INK, 700),
                   r(12, 460, 276, 109, BG, 22), t(30, 495, 'Gemini’ye sor', 16, INK2),
                   ikon('arti', 27, 525), ikon('mikrofon', 242, 525))
    def satir(y, baslik, simge):
        return r(14, y, 272, 52, soluk, 14) + ikon(simge, 28, y+14, 24, mavi) + t(66, y+33, baslik, 16, mavi, 700)
    def yan_menu(hedef_no, secim):
        return sahne('menu', bas, t(20, 72, 'Menü', 22, INK, 800), satir(104, 'Yeni sohbet', 'kalem'),
                     hedef(hedef_no, 14, 172, 272, 52, satir(172, 'Videolar', 'reels')) if secim == 'video' else satir(172, 'Videolar', 'reels'),
                     t(20, 272, 'Not defterleri', 17, INK, 800),
                     hedef(hedef_no, 14, 293, 272, 52, satir(293, 'Yeni not defteri', 'arti')) if secim == 'defter' else satir(293, 'Yeni not defteri', 'arti'),
                     t(20, 410, 'Son sohbetler', 16, INK2, 700), r(20, 434, 204, 10, BG3, 5), r(20, 468, 158, 10, BG3, 5))
    ad = sahne('ad', bas, t(18, 84, 'Yeni not defteri', 23, INK, 800), t(20, 164, 'Ad', 15, INK2, 600),
               hedef(3, 16, 178, 268, 62, cer(16, 178, 268, 62, mavi, 12, 2, BG), t(32, 216, 'Dükkanım', 19, INK, 700)),
               mavi_dugme(268, 'Oluştur', renk=mavi), klavye())
    giris = sahne('mesaj', bas, t(18, 76, 'Dükkanım', 22, INK, 800), satir(115, 'Kaynak ekle', 'arti'),
                  r(18, 328, 116, 44, INK, 12), t(42, 356, 'Yapıştır', 16, BG, 700),
                  hedef(4, 14, 386, 272, 156, cer(14, 386, 272, 156, mavi, 20, 2, BG),
                        t(31, 420, 'Mahalle Fırını', 18, INK, 700), t(31, 450, 'Simit ve ekmek yapıyoruz.', 15, INK2),
                        c(249, 506, 21, mavi), ikon('yukari', 237, 494, 24, BG)))
    tekrar = sahne('tekrar', bas, t(20, 80, 'Not defterleri', 22, INK, 800), satir(115, 'Yeni not defteri', 'arti'),
                    hedef(5, 14, 186, 272, 52, satir(186, 'Dükkanım', 'kitap')))
    yaz('gemini-defter.svg', svg([acilis, yan_menu(2, 'defter'), ad, giris, tekrar]))

    ekle = sahne('ekle', bas, t(20, 80, 'Videolar', 23, INK, 800), r(18, 112, 264, 198, soluk, 20),
                 ikon('oynat', 120, 176, 60, mavi), hedef(3, 14, 332, 272, 118,
                 satir(332, 'Resim ekle', 'kamera'), satir(398, 'Video ekle', 'reels')),
                 r(16, 476, 268, 92, BG, 18), t(32, 516, 'Videonu tarif et', 16, INK2))
    gonder = sahne('gonder', bas, t(20, 80, 'Videolar', 23, INK, 800), tabela_dukkan(150, 193, 82, 'FIRIN'),
                   hedef(4, 15, 320, 270, 134, cer(15, 320, 270, 134, mavi, 18, 2, BG),
                         t(30, 351, '8 saniye, dik video.', 16, INK, 700), t(30, 380, 'Fırının girişini göster.', 16),
                         t(30, 409, 'Türkçe bir sesle…', 16), t(222, 438, '9:16', 15, mavi, 700)),
                   hedef(5, 14, 486, 272, 52, satir(486, 'Gönder', 'gonder')))
    son = sahne('indir', bas, t(20, 80, 'Videon hazır', 23, INK, 800),
                r(52, 105, 196, 330, DARK, 18), tabela_dukkan(150, 245, 78, 'FIRIN'), ikon('oynat', 128, 358, 44, BG),
                hedef(6, 14, 464, 272, 52, satir(464, 'Paylaş', 'paylas_ios')))
    yaz('gemini-video.svg', svg([acilis, yan_menu(2, 'video'), ekle, gonder, son]))


# ---------------------------------------------------------------- 3. Profesyonel hesaba geç

def ayarlar_listesi(hedefler):
    """Instagram 'Ayarlar ve hareketler' ekranı. hedefler: satır adı -> adım no."""
    out = [ust_cubuk('Ayarlar ve hareketler'), r(16, 78, 268, 34, BG2, 10), ikon('ara', 26, 86, 18, INK3, 2.2),
           t(50, 100, 'Ara', 13.5, INK3)]
    if 'Hesap Merkezi' in hedefler:
        kart = (cer(16, 124, 268, 62, LINE, 12, 1.2, BG) + ikon('kalkan', 28, 143, 24, INK, 2)
                + t(64, 151, 'Hesap Merkezi', 14, INK, 700) + t(64, 170, 'Şifre, güvenlik, kişisel bilgiler', 12, INK3)
                + ikon('sag', 266, 148, 14, INK3, 2))
        out.append(hedef(hedefler['Hesap Merkezi'], 14, 122, 272, 66, kart))
        y = 202
    else:
        y = 128
    out.append(bolum_etiketi(y + 12, "Instagram'ı nasıl kullanıyorsun"))
    y += 22
    for ad, ik in [('Kaydedilenler', 'kaydet'), ('Arşiv', 'arsiv'), ('Bildirimler', 'zil'), ('Zaman yönetimi', 'saat')]:
        out.append(satir(y, ad, ik, hedefler.get(ad)))
        y += 46
    out.append(bolum_etiketi(y + 18, 'Profesyonellere yönelik'))
    y += 28
    for ad, ik in [('Hesap türü ve araçlar', 'grafik'), ('İşletme araçları ve kontrolleri', 'izgara')]:
        out.append(satir(y, ad, ik, hedefler.get(ad)))
        y += 46
    return ''.join(out)



def ig_sayfa(kullanici, adim, kisisel=False):
    """Dükkanın adını, hesabını ve gezinme çubuğunu tek sayfada birleştir."""
    hesap = 'kisisel' if kisisel else 'firin'
    ad = 'Deniz Yılmaz' if kisisel else FIRIN_AD
    ilk = kullanici == ILK_KULLANICI
    etiket = '' if kisisel else ig_alan('ilk' if ilk else 'kullanici', 192)
    baslik = t(18, 62, kullanici, 16, INK, 800, ek=etiket)
    if kisisel:
        baslik = hedef(1, 12, 38, 172, 36, baslik, yol('M155 54l5 5 5-5', INK, 2))
    menu = ikon('menu', 260, 44, 24, INK, 2.2)
    duzenle = r(16, 208, 130, 34, BG2, 8) + t(81, 230, 'Profili düzenle', 13, INK, 700, 'middle')
    if adim == 'profesyonel':
        menu = hedef(2, 252, 38, 40, 36, menu)
    elif adim == 'duzenle':
        duzenle = hedef(1, 15, 207, 132, 36, duzenle)
    return ''.join([
        zemin(), durum(), baslik, ikon('arti_kare', 222, 44, 24), menu,
        ig_resim(hesap, 'profil', 58, 124, 39),
        ''.join(t(x, 120, n, 15.5, INK, 800, 'middle') + t(x, 139, l, 12, INK2, None, 'middle')
                for x, n, l in [(139, '0', 'gönderi'), (201, '12', 'takipçi'), (259, '30', 'takip')]),
        t(18, 190, ad, 15, INK, 800, ek='' if kisisel else ig_alan('ad', 262)),
        duzenle, r(152, 208, 132, 34, BG2, 8), t(218, 230, 'Profili paylaş', 13, INK, 700, 'middle'),
        ikon('izgara', 62, 262, 22, INK, 1.8), ikon('reels', 216, 262, 22, INK3, 1.8), r(0, 292, 150, 1.5, INK),
        '<circle cx="150" cy="372" r="34" fill="none" stroke="%s" stroke-width="2"/>' % INK,
        ikon('kamera', 134, 356, 32, INK, 1.6),
        t(150, 436, 'İlk fotoğrafını paylaş', 16, INK, 800, 'middle'),
        t(150, 458, 'Paylaştıkların profilinde görünür.', 12.5, INK2, None, 'middle'),
        ig_alt(hesap, profil=1 if adim == 'profesyonel' else None)])


def instagram_kurulum():
    bas = zemin() + durum()
    def alan(n, y, etiket, deger, ek=''):
        return hedef(n, 16, y, 268, 68, cer(16, y, 268, 68, INK3, 11),
                     t(30, y+23, etiket, 13, INK2), t(30, y+49, deger, 16, INK, 700, ek=ek))
    def kayit(n, baslik, etiket, deger):
        return sahne('adim%d' % n, bas, ust_cubuk(''), t(16, 113, baslik, 20, INK, 800),
                      alan(n, 148, etiket, deger, ig_alan('ad' if n == 6 else 'ilk', 234) if n in (6, 7) else ''), mavi_dugme(240, 'İleri'), klavye())
    ac = sahne('kayit', bas, t(150, 155, 'Instagram', 28, INK, 800, 'middle'),
               mavi_dugme(280, 'Giriş yap'), hedef(1, 16, 481, 268, 46,
               cer(16, 481, 268, 46, BLUE, 23), t(150, 510, 'Yeni hesap oluştur', 16, BLUE, 700, 'middle')))
    yaz('hesap-ac.svg', svg([ac, kayit(2, 'Nasıl ulaşabiliriz?', 'Telefon veya e-posta', 'ornek@example.com'),
           kayit(3, 'Kodunu gir', 'Onay kodu', '•  •  •  •  •  •'),
           kayit(4, 'Şifre oluştur', 'Yeni şifre', '•  •  •  •  •  •  •  •  •  •  •  •'),
           kayit(5, 'Doğum tarihin ne?', 'Doğum tarihi', 'Gün  /  Ay  /  Yıl'),
           kayit(6, 'Adını yaz', 'Ad', FIRIN_AD),
           kayit(7, 'Kullanıcı adı seç', 'Kullanıcı adı', ILK_KULLANICI)]))
    yaz('ikinci-hesap.svg', svg([sahne('profil', ig_sayfa('kisiselhesabim', 'ekle', kisisel=True)),
       sahne('sec', bas, ust_cubuk('Hesaplar'), satir(104, 'kisiselhesabim'), satir(160, 'Hesap ekle', 'arti', 2, BLUE)),
       sahne('ekle', bas, ust_cubuk('Hesap ekle'), mavi_dugme(174, 'Mevcut hesaba giriş yap'),
          hedef(3, 16, 240, 268, 48, cer(16, 240, 268, 48, BLUE, 20), t(150, 270, 'Yeni hesap oluştur', 15, BLUE, 700, 'middle')))]))
    duzenle = sahne('profil', ig_sayfa(ILK_KULLANICI, 'duzenle'))
    def duzenleme(ad, bolumler):
        return sahne(ad, bas, ust_cubuk('Profili düzenle'), ig_resim('firin', 'duzenle', 150, 140, 40), *bolumler)
    kullanici = duzenleme('kullanici', [satir(252, 'Ad', sag=FIRIN_AD, sag_ek=ig_alan('ad', 205)), satir(302, 'Kullanıcı adı', no=2, sag=ILK_KULLANICI, sag_ek=ig_alan('ilk', 147)), satir(352, 'Biyografi')])
    yeni = sahne('yeni', bas, ust_cubuk('Kullanıcı adı'), alan(3, 122, 'Kullanıcı adı', SON_KULLANICI, ig_alan('kullanici', 232)), klavye(),
                 hedef(4, 226, 37, 60, 38, t(253, 62, 'Bitti', 16, BLUE, 700, 'middle')))
    yaz('kullanici-adi.svg', svg([duzenle, kullanici, yeni]))
    gorsel = duzenleme('bilgiler', [
            hedef(2, 36, 190, 228, 39, t(150, 215, 'Fotoğrafı düzenle', 16, BLUE, 700, 'middle')),
            satir(252, 'Ad', no=3, sag=FIRIN_AD, sag_ek=ig_alan('ad', 205)), satir(302, 'Kullanıcı adı', sag=SON_KULLANICI, sag_ek=ig_alan('kullanici', 147)),
            satir(352, 'Biyografi', no=4), satir(402, 'Bağlantılar'), satir(452, 'İletişim seçenekleri')])
    bio = sahne('bio', bas, ust_cubuk('Biyografi'), hedef(5, 16, 110, 268, 110, cer(16, 110, 268, 110, LINE, 12),
                t(28, 141, 'Her sabah sıcak simit ve ekmek', 15, ek=ig_alan('bio1', 240)),
                t(28, 169, 'Bostanlı, iskele karşısı', 15, ek=ig_alan('bio2', 240)),
                t(28, 197, 'Pazar hariç 07.00–18.00', 15, ek=ig_alan('bio3', 240))),
                r(28, 238, 104, 40, INK, 13), t(80, 264, 'Yapıştır', 15, BG, 700, 'middle'), klavye(),
                hedef(6, 226, 37, 60, 38, t(253, 62, 'Bitti', 16, BLUE, 700, 'middle')))
    yaz('profili-duzenle.svg', svg([sahne('profil', ig_sayfa(SON_KULLANICI, 'duzenle')), gorsel, bio]))

def profesyonel():
    a = sahne('a', ig_sayfa(SON_KULLANICI, 'profesyonel'))

    b = sahne('b', zemin(), durum(), ayarlar_listesi({'Hesap türü ve araçlar': 3}))

    fayda = ''.join(ikon(ik, 34, 214 + i * 50, 24, INK, 1.8) + t(70, 224 + i * 50, bas, 13.5, INK, 700) + t(70, 242 + i * 50, alt, 12, INK3)
                    for i, (ik, bas, alt) in enumerate([('grafik', 'İstatistikler', 'Kaç kişinin gördüğünü öğren'),
                                                       ('telefon', 'İletişim düğmeleri', 'Ara, mesaj, yol tarifi'),
                                                       ('konum', 'Adres ve kategori', 'Müşteri seni kolay bulur')]))
    c_ = sahne('c', zemin(), durum(), ust_cubuk('Hesap türü ve araçlar'),
               t(18, 108, 'Kişisel hesap kullanıyorsun.', 13.5, INK2),
               t(18, 128, 'Profesyonel hesap ücretsizdir:', 13.5, INK2),
               r(16, 190, 268, 158, '#fafafa', 12), fayda,
               hedef(4, 8, 366, 284, 46, t(18, 394, 'Profesyonel hesaba geç', 15, BLUE, 700), ikon('sag', 270, 382, 16, BLUE, 2.2)),
               r(18, 416, 266, 0.6, LINE), t(18, 446, 'Yeni profesyonel hesap ekle', 14, INK2))

    kategoriler = ['Fırın', 'Kafe', 'Restoran', 'Berber', 'Market', 'Kasap']
    liste = []
    for i, ad in enumerate(kategoriler):
        y = 206 + i * 46
        parca = t(18, y + 28, ad, 14.5, INK, 700 if i == 0 else None, ek=ig_alan('kategori', 214) if i == 0 else '') + secim(268, y + 23, i == 0)
        liste.append(hedef(5, 8, y + 2, 284, 42, parca) if i == 0 else parca)
    d = sahne('d', zemin(), durum(), ust_cubuk(''), t(18, 104, 'İşini en iyi anlatan', 19, INK, 800),
              t(18, 128, 'kategori hangisi?', 19, INK, 800), t(18, 152, 'Profilinde görünür. Sonra değiştirebilirsin.', 12, INK3),
              r(16, 166, 268, 34, BG2, 10), ikon('ara', 26, 174, 18, INK3, 2.2), t(50, 188, 'Kategori ara', 13.5, INK3),
              ''.join(liste), mavi_dugme(530, 'Bitti'))

    def tur(y, bas, alt1, alt2, secili, no=None):
        kutu = (cer(16, y, 268, 96, BLUE if secili else LINE, 12, 2 if secili else 1.2, '#f2f8ff' if secili else BG)
                + t(32, y + 32, bas, 15.5, INK, 800) + t(32, y + 54, alt1, 12.5, INK2) + t(32, y + 72, alt2, 12.5, INK2)
                + secim(262, y + 30, secili))
        return hedef(no, 14, y - 2, 272, 100, kutu) if no else kutu
    e = sahne('e', zemin(), durum(), ust_cubuk(''), t(18, 104, 'Hangisi seni daha iyi', 19, INK, 800),
              t(18, 128, 'anlatıyor?', 19, INK, 800),
              tur(156, 'İşletme', 'Dükkanlar, restoranlar ve', 'yerel işletmeler için.', True, 6),
              tur(266, 'İçerik üreticisi', 'Kendini tanıtan kişiler,', 'sanatçılar için.', False),
              mavi_dugme(530, 'İleri'))
    yaz('profesyonel.svg', svg([a, b, c_, d, e]))


# ---------------------------------------------------------------- 4. İyi doldurulmuş profil

def iyi_profil():
    one_cikanlar = ''.join(
        '<circle cx="%s" cy="364" r="25" fill="none" stroke="%s" stroke-width="1.4"/>' % (x, LINE)
        + c(x, 364, 21, renk) + ikon(ik, x - 10, 354, 20, BG, 2) + t(x, 406, ad, 11, INK, None, 'middle')
        for x, ad, ik, renk in [(46, 'Ürünler', 'kitap', RED), (112, 'Saatler', 'saat', BROWN), (178, 'Dükkan', 'kamera', ORANGE),
                                (244, 'Yol tarifi', 'konum', GREEN)])

    def karo(x, zem, icerik, sayi):
        return (r(x, 442, 99, 106, zem) + icerik + ikon('reels', x + 6, 448, 14, BG, 1.8)
                + ikon('oynat', x + 6, 528, 12, BG, 1.5, BG) + t(x + 22, 539, sayi, 10.5, BG, 700))
    ekmek = ('<ellipse cx="49" cy="496" rx="41" ry="25" fill="#efaa54"/>'
             + yol('M28 486l8 16M43 482l10 23M59 482l10 20', '#ffdf9b', 5))
    simit = c(150, 494, 35, '#9d451b') + c(150, 494, 29, '#cf652c') + c(150, 494, 14, CREAM)
    # Dükkanını tanıtan okurun örnek sayfasında fırına ait ürünler görünmesin.
    def vitrin(ornek, yer_tutucu):
        return ('<g data-ig-vitrin="firin">' + ornek + '</g>'
                + '<g data-ig-vitrin="dukkan" display="none">' + yer_tutucu + '</g>')

    izgara = (karo(0, '#405787', vitrin(r(0, 442, 99, 106, '#7e452c') + ekmek,
                                        ikon('kamera', 30, 477, 38, BG, 1.4)), '4.100')
              + karo(100.5, '#317b77', vitrin(r(100.5, 442, 99, 106, '#ebb773') + simit,
                                              ikon('reels', 131, 477, 38, BG, 1.4)), '1.200')
              + karo(201, '#476088', ig_resim('firin', 'gonderi', 250, 495, 35), '980'))
    a = ''.join([zemin(), durum(), t(18, 62, SON_KULLANICI, 16, INK, 800, ek=ig_alan('kullanici', 192)), ikon('arti_kare', 222, 44, 24), ikon('menu', 260, 44, 24, INK, 2.2),
                 hedef(1, 16, 82, 86, 86, '<circle cx="59" cy="125" r="41" fill="none" stroke="%s" stroke-width="2.5"/>' % RED,
                       ig_resim('firin', 'profil', 59, 125, 37)),
                 ''.join(t(x, 121, n, 15.5, INK, 800, 'middle') + t(x, 139, l, 11.5, INK2, None, 'middle')
                         for x, n, l in [(146, '3', 'gönderi'), (206, '12', 'takipçi'), (262, '30', 'takip')]),
                 hedef(2, 12, 174, 272, 42, t(18, 192, FIRIN_AD, 15, INK, 800, ek=ig_alan('ad', 255)),
                       t(18, 210, 'Fırın', 12.5, INK2, ek=ig_alan('kategori', 250))),
                 hedef(3, 12, 216, 270, 58, t(18, 232, 'Her sabah sıcak simit ve ekmek', 12.5, INK, ek=ig_alan('bio1', 255)),
                       t(18, 250, 'Bostanlı, iskele karşısı', 12.5, INK, ek=ig_alan('bio2', 255)),
                       t(18, 268, 'Pazar hariç 07.00–18.00', 12.5, INK, ek=ig_alan('bio3', 255))),
                 hedef(4, 12, 280, 276, 40, r(16, 284, 86, 32, BLUE, 8), t(59, 305, 'Ara', 12.5, BG, 700, 'middle'),
                       r(106, 284, 86, 32, BG2, 8), t(149, 305, 'Mesaj', 12.5, INK, 700, 'middle'),
                       r(196, 284, 88, 32, BG2, 8), t(240, 305, 'Yol tarifi', 12.5, INK, 700, 'middle')),
                 hedef(5, 12, 332, 276, 82, one_cikanlar),
                 ikon('izgara', 62, 416, 20, INK, 1.8), ikon('reels', 216, 416, 20, INK3, 1.8), r(0, 440, 150, 1.5, INK),
                 hedef(6, 0, 442, 300, 106, izgara),
                 ig_alt('firin')])
    yaz('iyi-profil.svg', svg([a]))


# ---------------------------------------------------------------- 5. Reels paylaş

def galeri(secili=False):
    renkler = ['#5a3a28', '#c96f3e', '#8a6a52', '#3f4c5a', '#b98d5f', '#6d5446', '#2a1d15', '#a35a3a', '#4f5b3a']
    sureler = ['0:15', '0:22', '0:09', '0:31', '0:12', '0:18', '0:27', '0:08', '0:14']
    out = []
    for i in range(9):
        x, y = (i % 3) * 100.5, 118 + (i // 3) * 134
        karo = r(x, y, 99, 132, renkler[i])
        if i == 0:
            karo += kazan(x + 50, y + 72, 52)
        karo += t(x + 92, y + 124, sureler[i], 10.5, BG, 700, 'end')
        if secili and i == 0:
            karo += cer(x + 1.5, y + 1.5, 96, 129, BG, 0, 3) + c(x + 84, y + 15, 10, BLUE) + t(x + 84, y + 19.5, '1', 12, BG, 800, 'middle')
            out.append(hedef(3, x, y, 99, 132, karo))
        else:
            out.append(karo if not secili else karo + r(x, y, 99, 132, 'rgba(0,0,0,.25)'))
    return ''.join(out)


def galeri_alt(reels_no=None):
    reels = r(186, 553, 70, 28, '#3a3a3a', 14) + t(221, 572, 'REELS', 12, BG, 800, 'middle')
    return (r(0, 540, W, 60, '#000000') + t(70, 572, 'GÖNDERİ', 12, '#9a9a9a', 700, 'middle')
            + t(140, 572, 'HİKAYE', 12, '#9a9a9a', 700, 'middle')
            + (hedef(reels_no, 182, 549, 78, 36, reels) if reels_no else reels))


def paylas():
    hikayeler = ''.join('<circle cx="%s" cy="112" r="29" fill="none" stroke="%s" stroke-width="2.2"/>' % (x, renk)
                        + (ig_resim('lokanta', 'hikaye', x, 112, 25) if ad == 'Hikayen' else c(x, 112, 25, zem)) + t(x, 158, ad, 10.5, INK, None, 'middle')
                        for x, ad, renk, zem in [(44, 'Hikayen', LINE, BG3), (112, 'carsi.firini', ORANGE, '#e8c89a'),
                                                 (180, 'nalbur.ali', ORANGE, '#9fb4c7'), (248, 'terzi.nur', ORANGE, '#d9b8c4')])
    a = sahne('a', zemin(), durum(), ikon('kalp', 222, 44, 24), ikon('gonder', 260, 44, 24),
              hikayeler, r(0, 172, W, 0.6, LINE),
              c(30, 198, 14, '#e8c89a'), t(52, 203, 'carsi.firini', 13, INK, 700),
              r(0, 222, W, 240, '#ead9c0'),
              '<ellipse cx="110" cy="342" rx="62" ry="34" fill="#b97a3d"/><ellipse cx="196" cy="336" rx="52" ry="30" fill="#c98b4a"/>',
              yol('M74 336c18-10 52-10 72 0M160 330c16-8 40-8 56 0', '#8a5426', 3),
              ikon('kalp', 14, 474, 24), ikon('yorum', 54, 474, 24), ikon('gonder', 94, 474, 24), ikon('kaydet', 262, 474, 24),
              t(16, 522, '218 beğenme', 12.5, INK, 700),
              ig_alt('lokanta', arti=1))

    b = sahne('b', zemin('#000000'), durum(True), ikon('kapat', 14, 42, 24, BG, 2.2), t(150, 62, 'Yeni reels', 15.5, BG, 700, 'middle'),
              t(16, 104, 'Son çekilenler', 14, BG, 700), ikon('sag', 116, 92, 14, BG, 2.4),
              galeri(), galeri_alt(2))

    c_ = sahne('c', zemin('#000000'), durum(True), ikon('kapat', 14, 42, 24, BG, 2.2), t(150, 62, 'Yeni reels', 15.5, BG, 700, 'middle'),
               t(16, 104, 'Son çekilenler', 14, BG, 700), galeri(True), galeri_alt(),
               hedef(4, 206, 490, 84, 42, r(210, 494, 76, 34, BLUE, 17), t(248, 516, 'İleri', 14, BG, 700, 'middle')))

    araclar = ''.join(ikon(ad, 252, y, 26, BG, 2) for ad, y in [('muzik', 122), ('cikartma', 172), ('kirp', 222)])
    d = sahne('d', zemin('#000000'), durum(True), r(0, 36, W, 500, DARK, 14), kazan(150, 380, 170),
              r(42, 148, 216, 62, BG, 10), t(150, 174, "Sabah 5'te bu kazanı", 15, INK, 800, 'middle'),
              t(150, 196, 'kim kaynatıyor?', 15, INK, 800, 'middle'),
              ikon('kapat', 14, 50, 24, BG, 2.2),
              hedef(5, 244, 62, 46, 42, r(246, 64, 42, 38, 'rgba(255,255,255,.18)', 10), t(267, 90, 'Aa', 18, BG, 800, 'middle')),
              araclar,
              r(212, 552, 72, 34, BLUE, 17), t(248, 574, 'İleri', 14, BG, 700, 'middle'))

    e = sahne('e', zemin(), durum(), ust_cubuk('Yeni reels', orta=True),
              r(16, 86, 74, 130, DARK, 8), kazan(53, 166, 50),
              hedef(6, 96, 84, 192, 134, t(102, 106, 'Sabahın ilk kazanı.', 13, INK), t(102, 125, "1994'ten beri aynı tarif,", 13, INK),
                    t(102, 144, 'aynı köşe. Çarşı içi,', 13, INK), t(102, 163, 'Belediye karşısı.', 13, INK),
                    t(102, 190, '#işkembe #çorba #çarşı', 12.5, '#00376b')),
              r(0, 232, W, 0.6, LINE),
              satir(240, 'Kişileri etiketle', 'kisi'),
              satir(286, 'Konum ekle', 'konum', 7),
              satir(332, 'Hedef kitle', 'goz', sag='Herkes'),
              satir(378, 'Diğer ayarlar', 'izgara'),
              mavi_dugme(528, 'Paylaş', 8))
    yaz('paylas.svg', svg([a, b, c_, d, e]))


# ---------------------------------------------------------------- 6. Kayıtlı yanıtlar ve mesaj istekleri

def mesajlar():
    a = sahne('a', zemin(), durum(), ayarlar_listesi({'İşletme araçları ve kontrolleri': 1}))

    b = sahne('b', zemin(), durum(), ust_cubuk('İşletme araçları ve kontrolleri'),
              bolum_etiketi(100, 'Mesajlar'),
              satir(112, 'Kayıtlı yanıtlar', 'yorum', 2), satir(158, 'Sık sorulan sorular', 'kitap'),
              satir(204, 'Mesaj kontrolleri', 'kilit'),
              bolum_etiketi(282, 'Diğer'), satir(294, 'Satış ortaklıkları', 'kisi'), satir(340, 'Reklamlar', 'grafik'))

    c_ = sahne('c', zemin(), durum(), ikon('kapat', 14, 44, 24, INK, 2.2), t(150, 62, 'Kayıtlı yanıt', 15.5, INK, 700, 'middle'),
               ikon('tik', 262, 44, 24, BLUE, 2.6),
               hedef(3, 8, 90, 284, 58, t(18, 108, 'Kısayol', 12, INK3, 700), t(18, 134, 'saat', 16, INK), r(18, 144, 264, 1, INK)),
               hedef(4, 8, 158, 284, 110, t(18, 176, 'Mesaj', 12, INK3, 700),
                     t(18, 202, "Her gün sabah 6'dan gece 2'ye", 14, INK), t(18, 222, 'kadar açığız. Çarşı içi, Belediye', 14, INK),
                     t(18, 242, 'karşısı. Bekleriz!', 14, INK), r(18, 256, 264, 1, LINE)),
               klavye(380))

    d = sahne('d', zemin(), durum(), ikon('sol', 10, 44, 24, INK, 2.2), c(56, 56, 16, '#9fb4c7'), ikon('kisi', 46, 46, 20, BG, 2),
              t(80, 54, 'Mehmet Kaya', 14, INK, 700), t(80, 71, 'mehmetk', 11.5, INK3),
              ikon('telefon', 222, 44, 22, INK, 1.8), ikon('kamera', 258, 44, 22, INK, 1.8), r(0, 88, W, 0.6, LINE),
              t(150, 122, 'Bugün 08:12', 11, INK3, None, 'middle'),
              c(28, 172, 12, '#9fb4c7'), ikon('kisi', 20, 164, 16, BG, 1.5), r(46, 140, 196, 52, BG2, 20),
              t(62, 162, 'Merhaba, saat kaçta', 13.5, INK), t(62, 181, 'açıksınız? Sabah gelecektim.', 13.5, INK),
              hedef(5, 10, 464, 280, 62, cer(12, 466, 276, 58, LINE, 14, 1.2, BG), t(26, 489, 'saat', 13, INK, 800),
                    t(26, 509, "Her gün sabah 6'dan gece 2'ye kadar…", 12, INK2)),
              r(12, 534, 276, 42, BG2, 21), c(34, 555, 15, BLUE), ikon('kamera', 25, 546, 18, BG, 2), t(58, 560, 'saat', 14.5, INK))

    sohbetler = [('Mehmet Kaya', 'Merhaba, saat kaçta açıksınız?', '8 dk', '#9fb4c7'),
                 ('Ayşe Demir', 'Paket servis var mı?', '1 sa', '#d9b8c4'),
                 ('çarşı esnafı', 'Yarın 10 kişilik sipariş...', '3 sa', '#b9c7a3'),
                 ('Hasan Usta', 'Ellerine sağlık abi', 'dün', '#e0c39a')]
    e = sahne('e', zemin(), durum(), ust_cubuk('kadirustaiskembe', sag=ikon('kalem', 260, 44, 22, INK, 2)),
              r(16, 80, 268, 34, BG2, 10), ikon('ara', 26, 88, 18, INK3, 2.2), t(50, 102, 'Ara', 13.5, INK3),
              t(18, 150, 'Birincil', 14, INK, 800), r(18, 160, 54, 2, INK), t(96, 150, 'Genel', 14, INK3, 700),
              hedef(6, 150, 128, 112, 32, t(156, 150, 'İstekler (3)', 14, BLUE, 800)),
              ''.join(sohbet_satiri(172 + i * 64, *s) for i, s in enumerate(sohbetler)))
    yaz('mesajlar.svg', svg([a, b, c_, d, e]))


# ---------------------------------------------------------------- 7. İstatistikler

def istatistik():
    yan = ''.join(ikon(ad, 256, y, 26, BG, 2) + t(269, y + 44, s, 11.5, BG, 700, 'middle')
                  for ad, y, s in [('kalp', 250, '312'), ('yorum', 312, '24'), ('gonder', 374, '38')])
    a = sahne('a', zemin('#000000'), r(0, 0, W, 500, DARK), durum(True), kazan(140, 300, 190), yan,
              ig_resim('lokanta', 'gonderi', 30, 436, 13), t(50, 441, 'kadirustaiskembe', 12.5, BG, 700),
              t(18, 466, 'Sabahın ilk kazanı. 1994’ten beri…', 12.5, BG),
              hedef(1, 6, 500, 230, 44, r(0, 500, W, 48, '#1c1c1c'), ikon('grafik', 16, 512, 22, BG, 2.2),
                    t(48, 529, 'İstatistikleri gör', 14, BG, 700)),
              ig_alt('lokanta', koyu=True))

    sayilar = [('kalp', '312', 52), ('yorum', '24', 116), ('gonder', '38', 184), ('kaydet', '51', 248)]
    ust_sayilar = []
    for ad, s, x in sayilar:
        parca = ikon(ad, x - 12, 218, 24, INK, 1.8) + t(x, 264, s, 14, INK, 800, 'middle')
        if ad == 'kaydet':
            parca = hedef(3, x - 26, 210, 52, 62, parca)
        elif ad == 'gonder':
            parca = hedef(4, x - 26, 210, 52, 62, parca)
        ust_sayilar.append(parca)
    b = sahne('b', zemin(), durum(), ust_cubuk('Reels istatistikleri'),
              r(124, 82, 52, 92, DARK, 6), kazan(150, 136, 34),
              t(150, 196, 'Pazartesi · 0:18', 12, INK3, None, 'middle'),
              ''.join(ust_sayilar), r(16, 282, 268, 0.6, LINE),
              t(18, 312, 'Genel bakış', 15.5, INK, 800),
              hedef(2, 8, 322, 284, 36, t(18, 345, 'Görüntülenme', 14, INK), t(282, 345, '4.100', 14, INK, 800, 'end')),
              hedef(5, 8, 360, 284, 78, t(18, 383, 'Ulaşılan hesaplar', 14, INK), t(282, 383, '3.870', 14, INK, 800, 'end'),
                    r(18, 396, 59, 8, '#8a3ab9', 4), r(79, 396, 203, 8, '#e94e9b', 4),
                    t(18, 424, 'Takipçiler %22', 11.5, INK2), t(282, 424, 'Takip etmeyenler %78', 11.5, INK2, None, 'end')),
              t(18, 466, 'Etkileşimler', 14, INK), t(282, 466, '425', 14, INK, 800, 'end'),
              t(18, 502, 'Profil ziyaretleri', 14, INK), t(282, 502, '96', 14, INK, 800, 'end'))
    yaz('istatistik.svg', svg([a, b]))


# ---------------------------------------------------------------- 8. Öne çıkar (reklam)

def secenek(y, bas, alt, secili, no=None):
    s = t(18, y + 26, bas, 14.5, INK, 700) + t(18, y + 46, alt, 12.5, INK3) + secim(266, y + 30, secili) + r(18, y + 63, 266, 0.6, LINE)
    return hedef(no, 8, y + 2, 284, 60, s) if no else s


def one_cikar():
    a = sahne('a', zemin(), durum(), ust_cubuk('Gönderiler', orta=True),
              ig_resim('lokanta', 'gonderi', 30, 98, 14), t(52, 103, 'kadirustaiskembe', 13, INK, 700),
              r(0, 122, W, 286, DARK), kazan(150, 280, 170),
              r(0, 408, W, 50, '#fafafa'), t(16, 438, 'İstatistikleri gör', 13, BLUE, 700),
              hedef(1, 176, 414, 112, 38, r(178, 416, 108, 34, BLUE, 8), t(232, 438, 'Öne çıkar', 13.5, BG, 700, 'middle')),
              ikon('kalp', 14, 470, 24), ikon('yorum', 54, 470, 24), ikon('gonder', 94, 470, 24), ikon('kaydet', 262, 470, 24),
              t(16, 516, '312 beğenme', 12.5, INK, 700), t(16, 536, 'kadirustaiskembe Sabahın ilk kazanı…', 12.5, INK),
              ig_alt('lokanta'))

    b = sahne('b', zemin(), durum(), ust_cubuk('Hedef', orta=True),
              t(18, 106, 'Bu reklamla ne olsun', 19, INK, 800), t(18, 130, 'istiyorsun?', 19, INK, 800),
              secenek(150, 'Daha fazla profil ziyareti', 'Profiline gelsinler', False),
              secenek(214, 'Daha fazla web sitesi ziyareti', 'Sitene gitsinler', False),
              secenek(278, 'Daha fazla mesaj', "Sana Instagram'dan yazsınlar", True, 2),
              mavi_dugme(530, 'İleri'))

    c_ = sahne('c', zemin(), durum(), ust_cubuk('Hedef kitle', orta=True),
               t(18, 106, 'Reklamın kime gösterilsin?', 19, INK, 800),
               secenek(126, 'Otomatik', 'Instagram senin yerine seçsin', False),
               secenek(190, 'Kendi kitleni oluştur', 'Konumu, yaşı ve ilgi alanını sen seç', True, 3),
               mavi_dugme(530, 'İleri'))

    harita = ''.join([
        r(16, 130, 268, 270, '#e7eee4', 12),
        r(16, 196, 268, 10, BG), r(16, 318, 268, 12, BG), r(96, 130, 10, 270, BG), r(200, 130, 12, 270, BG),
        yol('M16 380c60-20 120 10 180-12s60-30 88-26', '#a9cbe6', 9),
        r(30, 142, 56, 44, '#d9e3d4', 4), r(116, 142, 74, 44, '#d9e3d4', 4), r(222, 214, 52, 94, '#d9e3d4', 4),
        r(30, 214, 56, 94, '#d9e3d4', 4), r(116, 340, 74, 30, '#d9e3d4', 4),
        '<circle cx="150" cy="262" r="62" fill="rgba(0,149,246,.16)" stroke="%s" stroke-width="2"/>' % BLUE,
        '<circle cx="150" cy="262" r="62" fill="none" stroke="%s" stroke-width="2" class="i-nabiz" opacity=".5"/>' % BLUE,
        yol('M150 266s-12-11-12-20a12 12 0 0 1 24 0c0 9-12 20-12 20z', RED, 2, RED), c(150, 246, 4, BG),
    ])
    kaydirici = (t(18, 430, 'Yarıçap', 13.5, INK2), t(282, 430, '3 km', 14, INK, 800, 'end'),
                 r(18, 446, 264, 4, BG3, 2), r(18, 446, 70, 4, BLUE, 2),
                 '<circle cx="88" cy="448" r="11" fill="%s" stroke="%s" stroke-width="1.2"/>' % (BG, LINE))
    d = sahne('d', zemin(), durum(), ust_cubuk('Konum', orta=True),
              r(16, 84, 268, 34, BG2, 17), r(150, 86, 132, 30, BG, 15), t(83, 106, 'Bölgesel', 13, INK3, 700, 'middle'),
              t(216, 106, 'Yerel', 13, INK, 800, 'middle'),
              hedef(4, 10, 126, 280, 334, harita, *kaydirici),
              mavi_dugme(530, 'Bitti'))

    e = sahne('e', zemin(), durum(), ust_cubuk('Bütçe ve süre', orta=True),
              hedef(5, 8, 86, 284, 232,
                    t(18, 112, 'Günlük bütçe', 15.5, INK, 800), t(18, 134, 'Kaydırdıkça tahmini erişim değişir.', 12, INK3),
                    r(18, 160, 264, 4, BG3, 2), r(18, 160, 38, 4, BLUE, 2),
                    '<circle cx="56" cy="162" r="11" fill="%s" stroke="%s" stroke-width="1.2"/>' % (BG, LINE),
                    t(18, 190, 'Az', 12, INK3), t(282, 190, 'Çok', 12, INK3, None, 'end'),
                    r(18, 214, 264, 0.6, LINE),
                    t(18, 246, 'Süre', 15.5, INK, 800),
                    c(36, 286, 17, BG2), yol('M29 286h14', INK, 2.4), t(150, 294, '3 gün', 22, INK, 800, 'middle'),
                    c(264, 286, 17, BG2), yol('M257 286h14M264 279v14', INK, 2.4)),
              r(16, 336, 268, 98, '#fafafa', 12),
              t(32, 366, 'Hedef', 13, INK3), t(268, 366, 'Daha fazla mesaj', 13, INK, 700, 'end'),
              t(32, 392, 'Kitle', 13, INK3), t(268, 392, '3 km çevre', 13, INK, 700, 'end'),
              t(32, 418, 'Süre', 13, INK3), t(268, 418, '3 gün', 13, INK, 700, 'end'),
              mavi_dugme(530, 'Öne çıkar', 6))
    yaz('one-cikar.svg', svg([a, b, c_, d, e]))


# ---------------------------------------------------------------- 9. İki adımlı doğrulama

def guvenlik():
    a = sahne('a', zemin(), durum(), ayarlar_listesi({'Hesap Merkezi': 1}))
    b = sahne('b', zemin(), durum(), ust_cubuk('Hesap Merkezi'),
              t(18, 104, 'Instagram ve diğer hesapların için', 13, INK3), bolum_etiketi(140, 'Hesap ayarları'),
              satir(152, 'Kişisel bilgiler', 'kisi'), satir(198, 'Şifre ve güvenlik', 'kalkan', 2),
              satir(244, 'Reklam tercihleri', 'grafik'), satir(290, 'Ödemeler', 'kopya'))
    c_ = sahne('c', zemin(), durum(), ust_cubuk('Şifre ve güvenlik'),
               bolum_etiketi(104, 'Giriş ve kurtarma'),
               satir(116, 'Şifreyi değiştir', 'anahtar'), satir(162, 'İki adımlı doğrulama', 'kalkan', 3),
               satir(208, 'Kayıtlı giriş bilgileri', 'kilit'),
               bolum_etiketi(290, 'Güvenlik kontrolleri'),
               satir(302, 'Nerede giriş yaptın', 'konum'), satir(348, 'Güvenlik kontrolü', 'tik'))
    d = sahne('d', zemin(), durum(), ust_cubuk(''),
              t(18, 104, 'Doğrulama yöntemini seç', 19, INK, 800),
              t(18, 128, 'Yeni bir telefondan girilince bu sorulur.', 12.5, INK3),
              secenek(146, 'Kimlik doğrulama uygulaması', 'Ayrı bir uygulama gerekir', False),
              secenek(210, 'SMS ya da WhatsApp', 'Telefonuna kod gelir', True, 4),
              mavi_dugme(530, 'İleri'))
    kutular = ''.join(cer(18 + i * 45, 196, 38, 50, INK if i < 4 else LINE, 8, 1.6, BG)
                      + (t(37 + i * 45, 229, '4815'[i], 20, INK, 800, 'middle') if i < 4 else '') for i in range(6))
    e = sahne('e', zemin(), durum(), ust_cubuk(''),
              t(18, 104, 'Kodu gir', 19, INK, 800),
              t(18, 128, 'Telefonuna gelen 6 haneli kodu yaz.', 12.5, INK3),
              hedef(5, 10, 186, 280, 70, kutular),
              t(18, 290, 'Kod gelmedi mi? Tekrar gönder', 13, BLUE, 700),
              mavi_dugme(530, 'İleri'))
    yaz('guvenlik.svg', svg([a, b, c_, d, e]))


# ---------------------------------------------------------------- çizimler

def kanca():
    out = [r(0, 0, 360, 190, '#fbf8f3', 14)]
    out.append(t(20, 32, 'Bir videonun 20 saniyesi', 12, INK3, 700))
    parcalar = [(20, 50, RED, 'Kanca', '0-2 sn', 'Durdur', 'Kapak açılır,', 'buhar yükselir'),
                (72, 214, '#c9b9a6', 'Hikaye', '2-17 sn', 'Göster', 'Çorba tabağa,', 'sirke, ekmek'),
                (288, 52, GREEN, 'Nerede', 'son 3 sn', 'Davet et', 'Adres ve', 'saatler')]
    for i, (x, w, renk, ad, sure, fiil, a1, a2) in enumerate(parcalar):
        out.append('<g class="i-belir" style="--s:%d">' % (i * 2)
                   + r(x, 46, w, 30, renk, 8) + t(x + w / 2, 66, ad, 12.5, BG, 800, 'middle')
                   + t(x + w / 2, 96, sure, 11, INK3, 700, 'middle')
                   + t(x + w / 2, 126, fiil, 13, INK, 800, 'middle')
                   + t(x + w / 2, 146, a1, 11, INK2, None, 'middle') + t(x + w / 2, 162, a2, 11, INK2, None, 'middle')
                   + '</g>')
    yaz('kanca.svg', svg(out, 360, 190))


def hafta_plani():
    gunler = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
    out = [r(0, 0, 360, 178, '#fbf8f3', 14)]
    for i, g in enumerate(gunler):
        x = 12 + i * 48.5
        if g == 'Paz':
            zem, ik, renk, s1, s2 = '#fdf1cf', 'kamera', '#9a6b00', '3 video', 'çek'
        elif g in ('Pzt', 'Çar', 'Cum'):
            zem, ik, renk, s1, s2 = '#fbe3dc', 'yukari', RED, 'Paylaş', ''
        else:
            zem, ik, renk, s1, s2 = '#efece7', 'yorum', '#8a7e70', 'Mesaj', 'cevapla'
        out.append('<g class="i-belir" style="--s:%d">' % i
                   + t(x + 22, 28, g, 12.5, INK, 800, 'middle') + r(x, 40, 44, 120, zem, 10)
                   + ikon(ik, x + 10, 62, 24, renk, 2.2) + t(x + 22, 118, s1, 10.5, renk, 800, 'middle')
                   + (t(x + 22, 133, s2, 10.5, renk, 700, 'middle') if s2 else '') + '</g>')
    yaz('hafta-plani.svg', svg(out, 360, 178))


def isik(dogru):
    out = [r(0, 0, 200, 150, '#e9e1d4')]
    if dogru:
        out += [r(14, 18, 46, 74, '#fff6d6'), cer(14, 18, 46, 74, '#b9a88e', 0, 3), r(36, 18, 3, 74, '#b9a88e'),
                '<path d="M60 30 L150 70 L150 120 L60 92z" fill="#fff3c4" opacity=".55" class="i-isik"/>',
                c(128, 78, 24, '#e8b98f'), c(120, 75, 2.6, INK), c(136, 75, 2.6, INK),
                yol('M120 87q8 6 16 0', INK, 2), r(108, 52, 40, 12, BG, 6),
                yol('M92 150c0-26 16-42 36-42s36 16 36 42', RED, 2, RED), r(118, 112, 20, 38, BG)]
    else:
        out += [r(64, 16, 76, 84, '#fffbe8'), cer(64, 16, 76, 84, '#b9a88e', 0, 3), r(100, 16, 3, 84, '#b9a88e'),
                r(64, 56, 76, 3, '#b9a88e'),
                c(102, 88, 24, '#3a3330'), yol('M66 150c0-26 16-42 36-42s36 16 36 42', '#2e2826', 2, '#2e2826')]
    yaz('isik-dogru.svg' if dogru else 'isik-ters.svg', svg(out, 200, 150))


def mesafe(yakin):
    out = [r(0, 0, 200, 150, '#3b2c22' if yakin else '#d8cfc3')]
    if yakin:
        out += ['<ellipse cx="100" cy="98" rx="86" ry="44" fill="#f4efe8"/>',
                '<ellipse cx="100" cy="92" rx="70" ry="32" fill="#e9c993"/>',
                c(78, 88, 6, '#d9a066'), c(116, 98, 5, '#d9a066'), c(100, 82, 4, '#c98d4e'), c(132, 86, 4, '#c98d4e'),
                yol('M150 60l40-34', '#c0c4ca', 7)]
        for i, x in enumerate([72, 100, 128]):
            out.append(yol('M%s 64c-8-8 8-16 0-26s8-16 0-24' % x, 'rgba(255,255,255,.8)', 3.5, ek=' class="i-buhar" style="--s:%d"' % i))
    else:
        out += [r(0, 96, 200, 54, '#b9ab98'), r(30, 30, 50, 60, '#c8bba9'), r(120, 20, 60, 70, '#c8bba9'),
                r(82, 88, 36, 8, '#8a7a66'),
                '<ellipse cx="100" cy="86" rx="10" ry="4" fill="#f4efe8"/>', r(96, 96, 8, 28, '#8a7a66')]
    for x, y, dx, dy in [(8, 8, 1, 1), (192, 8, -1, 1), (8, 142, 1, -1), (192, 142, -1, -1)]:
        out.append(yol('M%s %s v%s M%s %s h%s' % (x, y, 16 * dy, x, y, 16 * dx), BG, 2.5))
    yaz('yakin.svg' if yakin else 'uzak.svg', svg(out, 200, 150))


def defter():
    out = [r(0, 0, 360, 262, '#fbf8f3', 14), t(18, 28, 'İzlenme', 12, INK3, 700), r(18, 196, 324, 1.5, '#d2c7b7')]
    veriler = [('Kepenk', 'açılışı', 340, 2, '#d2c7b7'), ('Kazanın', 'kapağı', 4100, 38, RED), ('Müdavim', 'konuşuyor', 1200, 15, ORANGE)]
    for i, (a1, a2, izl, pay, renk) in enumerate(veriler):
        cx = 72 + i * 108
        h = max(6, izl / 4100.0 * 140)
        out.append(r(cx - 32, 196 - h, 64, h, renk, 8, ' class="i-cubuk" style="--s:%d"' % i))
        sayi = '{:,}'.format(izl).replace(',', '.')
        out.append(t(cx, 188 - h, sayi, 15, INK, 800, 'middle', ' class="i-belir" style="--s:%d"' % (i + 3)))
        out.append(t(cx, 216, a1, 11.5, INK, 700, 'middle') + t(cx, 231, a2, 11.5, INK, 700, 'middle'))
        out.append(ikon('gonder', cx - 26, 239, 13, INK3, 2) + t(cx - 9, 250, '%d paylaşma' % pay, 11, INK2))
    yaz('defter.svg', svg(out, 360, 262))


def cizgi_kagidi():
    out = [r(0, 0, 340, 214, '#e9e1d4', 14),
           '<g transform="rotate(-1.5 170 110)">', r(34, 18, 272, 182, '#fffdf5', 3, ' style="filter:drop-shadow(0 3px 4px rgba(0,0,0,.12))"'),
           r(140, 10, 60, 16, 'rgba(255,255,255,.7)'),
           t(170, 56, "Instagram'da gördüm", 26, INK, 700, 'middle', ' font-family="Caveat, cursive"')]
    for y in (78, 118, 158):
        out.append(r(48, y + 22, 244, 1, '#cfe0ef'))
    satirlar = [('Pzt', 7, 78), ('Sal', 5, 118), ('Çar', 11, 158)]
    s = 0.0
    for gun, adet, y in satirlar:
        out.append(t(52, y + 16, gun, 22, INK2, 700, None, ' font-family="Caveat, cursive"'))
        x = 100
        for i in range(adet):
            grup, sira = divmod(i, 5)
            if sira < 4:
                xx = x + grup * 52 + sira * 9
                out.append(yol('M%s %s l1 22' % (xx, y - 2), INK, 2.6, ek=' class="i-ciz" style="--s:%.2f"' % s))
            else:
                gx = x + grup * 52
                out.append(yol('M%s %s L%s %s' % (gx - 5, y + 16, gx + 33, y + 2), RED, 2.6, ek=' class="i-ciz" style="--s:%.2f"' % s))
            s += 0.4
    out.append('</g>')
    yaz('cizgi-kagidi.svg', svg(out, 340, 214))


def kitle(yakin):
    out = [r(0, 0, 200, 150, '#e7eee4'), r(0, 44, 200, 8, BG), r(0, 104, 200, 9, BG), r(58, 0, 8, 150, BG), r(140, 0, 9, 150, BG),
           yol('M0 132c50-14 90 6 130-8s50-20 70-18', '#a9cbe6', 8),
           r(10, 8, 40, 30, '#d9e3d4', 3), r(74, 8, 58, 30, '#d9e3d4', 3), r(158, 60, 34, 38, '#d9e3d4', 3), r(10, 60, 40, 38, '#d9e3d4', 3)]
    if yakin:
        out += ['<circle cx="100" cy="76" r="34" fill="rgba(0,149,246,.18)" stroke="%s" stroke-width="2"/>' % BLUE,
                '<circle cx="100" cy="76" r="34" fill="none" stroke="%s" stroke-width="2" opacity=".5" class="i-nabiz"/>' % BLUE]
        out += [c(x, y, 3.5, '#3b5a7a') for x, y in [(84, 64), (114, 88), (92, 96), (118, 62), (104, 56)]]
    else:
        out += [r(4, 4, 192, 142, 'rgba(0,149,246,.16)', 8, ' stroke="%s" stroke-width="2" stroke-dasharray="6 5"' % BLUE)]
        out += [c(x, y, 3.5, '#3b5a7a') for x, y in [(20, 20), (180, 30), (30, 130), (170, 128), (100, 76), (150, 90), (40, 80)]]
    out.append(yol('M100 80s-10-9-10-17a10 10 0 0 1 20 0c0 8-10 17-10 17z', RED, 2, RED))
    out.append(c(100, 63, 3.5, BG))
    yaz('kitle-yakin.svg' if yakin else 'kitle-genis.svg', svg(out, 200, 150))


def otuz_gun():
    haftalar = [('1. hafta', 'Kurulum', 'telefon', ('Gemini, dükkan projesi,', 'Instagram profili')),
                ('2. hafta', 'Düzen', 'saat', ('Çekim günü,', 'haftada 3 paylaşım')),
                ('3. hafta', 'Dinle', 'yorum', ('Mesaj saati,', 'video defteri')),
                ('4. hafta', 'Büyüt', 'grafik', ('Bir seri,', 'ilk küçük reklam'))]
    out = [r(0, 0, 360, 300, '#fbf8f3', 14), yol('M92 86 V 214 M268 86 V214 M92 150 H268', '#e0d5c4', 3, ek=' stroke-dasharray="2 7"')]
    for i, (h, bas, ik, alt) in enumerate(haftalar):
        x, y = 14 + (i % 2) * 172, 14 + (i // 2) * 140
        out.append('<g class="i-belir" style="--s:%d">' % i + r(x, y, 160, 128, BG, 14, ' stroke="#e6ddd0"')
                   + c(x + 28, y + 30, 16, RED if i == 0 else '#f6ded7') + ikon(ik, x + 18, y + 20, 20, BG if i == 0 else RED, 2.2)
                   + t(x + 54, y + 27, h, 11.5, RED, 800) + t(x + 54, y + 44, bas, 15, INK, 800)
                   + t(x + 14, y + 80, alt[0], 11.5, INK2) + t(x + 14, y + 97, alt[1], 11.5, INK2) + '</g>')
    yaz('otuz-gun.svg', svg(out, 360, 296))


IKONLAR['gozluk'] = 'M3 13a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0zM14 13a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0zM10 13h4'

if __name__ == '__main__':
    ana_ekran()
    chrome_ekle()
    gemini()
    instagram_kurulum()
    profesyonel()
    iyi_profil()
    paylas()
    mesajlar()
    istatistik()
    one_cikar()
    guvenlik()
    kanca()
    hafta_plani()
    isik(False)
    isik(True)
    mesafe(False)
    mesafe(True)
    defter()
    cizgi_kagidi()
    kitle(False)
    kitle(True)
    otuz_gun()
