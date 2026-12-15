"""Rehber için örnek medya: dik-tut.gif, ilk-iki-saniye.mp4 (+ kapak), uygulama ikonları."""
import math
import os
import random
import shutil
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

import tempfile

# Çalıştırma: python3 araclar/ornek-medya.py  (Pillow ve ffmpeg gerekir)
PROJE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDYA = os.path.join(PROJE, "kitaplar", "esnaf-yapay-zeka", "medya")
PUBLIC = os.path.join(PROJE, "public")
IS = os.path.join(tempfile.gettempdir(), "esnaf-rehberi-medya")

AV = "/System/Library/Fonts/Avenir Next.ttc"
GEO = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"
HEAVY, BOLD, DEMI, MED = 8, 0, 2, 5

PAPER = (244, 238, 226)
INK = (31, 27, 22)
RED = (180, 53, 31)
GREEN = (46, 107, 79)
YELLOW = (242, 193, 78)
CREAM = (255, 244, 230)
MUTED = (138, 126, 112)

_fonts = {}


def font(size, idx=BOLD, path=AV):
    key = (size, idx, path)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(path, size, index=idx) if path == AV else ImageFont.truetype(path, size)
    return _fonts[key]


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def ease_out_back(t):
    t = clamp(t)
    c1 = 1.70158
    return 1 + (c1 + 1) * (t - 1) ** 3 + c1 * (t - 1) ** 2


def text_layer(text, f, fill, shadow=0):
    l, t, r, b = f.getbbox(text)
    pad = 40 + shadow * 2
    layer = Image.new("RGBA", (r - l + pad * 2, b - t + pad * 2), (0, 0, 0, 0))
    if shadow:
        ImageDraw.Draw(layer).text((pad - l + shadow // 3, pad - t + shadow // 2), text, font=f, fill=(0, 0, 0, 150))
        layer = layer.filter(ImageFilter.GaussianBlur(shadow))
    ImageDraw.Draw(layer).text((pad - l, pad - t), text, font=f, fill=fill + (255,) if len(fill) == 3 else fill)
    return layer


def with_alpha(layer, a):
    if a >= 1:
        return layer
    out = layer.copy()
    out.putalpha(out.getchannel("A").point(lambda v: int(v * a)))
    return out


def paste_center(base, layer, cx, cy):
    x = int(cx - layer.width / 2)
    y = int(cy - layer.height / 2)
    if x < 0 or y < 0:
        crop = layer.crop((max(0, -x), max(0, -y), layer.width, layer.height))
        base.alpha_composite(crop, (max(0, x), max(0, y)))
    else:
        base.alpha_composite(layer, (x, y))


def pop(base, text, f, cx, cy, since, fill=(255, 255, 255), shadow=10):
    if since < 0:
        return
    layer = text_layer(text, f, fill, shadow)
    p = clamp(since / 0.28)
    s = 1.0 + 0.22 * (1 - ease_out_back(p))
    if abs(s - 1) > 0.002:
        layer = layer.resize((max(1, int(layer.width * s)), max(1, int(layer.height * s))), Image.LANCZOS)
    paste_center(base, with_alpha(layer, ease(since / 0.14)), cx, cy)


def gradient(size, top, bottom):
    w, h = size
    col = Image.new("RGB", (1, h))
    for y in range(h):
        k = y / (h - 1)
        col.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * k) for i in range(3)))
    return col.resize((w, h)).convert("RGBA")


def noise(size, strength=18, seed=1):
    rnd = random.Random(seed)
    w, h = size[0] // 4, size[1] // 4
    img = Image.new("L", (w, h))
    img.putdata([128 + rnd.randint(-strength, strength) for _ in range(w * h)])
    return img.resize(size, Image.BICUBIC)


# ------------------------------------------------------------------ GIF: telefonu dik tut


def gif_scene(size=720):
    img = gradient((size, size), (74, 38, 23), (168, 69, 43))
    d = ImageDraw.Draw(img)
    d.rectangle([0, int(size * 0.7), size, size], fill=(92, 52, 32))
    cx, by = size // 2, int(size * 0.64)
    d.chord([cx - 190, by - 150, cx + 190, by + 150], 0, 180, fill=CREAM)
    d.ellipse([cx - 190, by - 40, cx + 190, by + 40], fill=CREAM)
    d.ellipse([cx - 165, by - 28, cx + 165, by + 28], fill=(226, 200, 150))
    steam = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(steam)
    for i, x in enumerate([cx - 70, cx, cx + 70]):
        pts = [(x + 22 * math.sin(j / 6 + i * 1.7), by - 50 - j * 6) for j in range(42)]
        sd.line(pts, fill=(255, 244, 230, 180), width=14, joint="curve")
    img.alpha_composite(steam.filter(ImageFilter.GaussianBlur(5)))
    f = font(64, HEAVY)
    for i, word in enumerate(["KAZAN", "HAZIR"]):
        w = d.textlength(word, font=f)
        d.text(((size - w) / 2, 52 + i * 70), word, font=f, fill=CREAM)
    return img


def fade_text(base, text, f, cx, y, fill, a):
    if a <= 0.01:
        return
    layer = text_layer(text, f, fill)
    paste_center(base, with_alpha(layer, a), cx, y)


def gif_frame(t, scene):
    S = 2
    W, H = 640 * S, 440 * S
    img = Image.new("RGBA", (W, H), PAPER + (255,))
    d = ImageDraw.Draw(img)
    small = font(15 * S, BOLD)
    for x, label in [(150, "ÇEKERKEN"), (480, "İZLEYEN BÖYLE GÖRÜR")]:
        w = d.textlength(label, font=small)
        d.text((x * S - w / 2, 22 * S), label, font=small, fill=RED)

    # elde tutulan telefon: yan → dik
    icon = Image.new("RGBA", (220 * S, 220 * S), (0, 0, 0, 0))
    idr = ImageDraw.Draw(icon)
    pw, ph = 80 * S, 144 * S
    x0, y0 = (220 * S - pw) // 2, (220 * S - ph) // 2
    idr.rounded_rectangle([x0, y0, x0 + pw, y0 + ph], radius=16 * S, fill=CREAM + (255,), outline=INK, width=6 * S)
    idr.ellipse([x0 + pw / 2 - 6 * S, y0 + 12 * S, x0 + pw / 2 + 6 * S, y0 + 24 * S], fill=INK)
    idr.rounded_rectangle([x0 + pw / 2 - 16 * S, y0 + ph - 18 * S, x0 + pw / 2 + 16 * S, y0 + ph - 12 * S], radius=3 * S, fill=INK)
    rot = icon.rotate(90 * (1 - t), resample=Image.BICUBIC)
    img.alpha_composite(rot, (150 * S - 110 * S, 196 * S - 110 * S))

    lab = font(24 * S, DEMI)
    k = ease((t - 0.35) / 0.3)
    fade_text(img, "Yan tuttun", lab, 150 * S, 330 * S, INK, 1 - k)
    fade_text(img, "Dik tuttun", lab, 150 * S, 330 * S, INK, k)

    d.line([(282 * S, 210 * S), (352 * S, 210 * S)], fill=MUTED, width=5 * S)
    d.polygon([(352 * S, 197 * S), (372 * S, 210 * S), (352 * S, 223 * S)], fill=MUTED)

    fx0, fy0, fx1, fy1 = 392, 52, 568, 370
    d.rounded_rectangle([fx0 * S, fy0 * S, fx1 * S, fy1 * S], radius=28 * S, fill=INK)
    sx0, sy0, sx1, sy1 = fx0 + 8, fy0 + 8, fx1 - 8, fy1 - 8
    d.rounded_rectangle([sx0 * S, sy0 * S, sx1 * S, sy1 * S], radius=21 * S, fill=(10, 8, 6))
    sw, sh = sx1 - sx0, sy1 - sy0
    ch = sw * 9 / 16 + (sh - sw * 9 / 16) * t
    ratio = sw / ch
    n = scene.width
    cw, chh = (n, n / ratio) if ratio >= 1 else (n * ratio, n)
    box = tuple(int(v) for v in ((n - cw) / 2, (n - chh) / 2, (n + cw) / 2, (n + chh) / 2))
    content = scene.crop(box).resize((int(sw * S), int(ch * S)), Image.LANCZOS)
    mask = Image.new("L", content.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, content.width - 1, content.height - 1], radius=int(21 * S * t), fill=255)
    top = int(((sy0 + sy1) / 2 - ch / 2) * S)
    img.paste(content, (sx0 * S, top), mask)

    verdict = font(26 * S, BOLD)
    for label, color, mark, a in [("Küçücük kalıyor", RED, "x", 1 - k), ("Bütün ekranı kaplıyor", GREEN, "v", k)]:
        if a <= 0.01:
            continue
        layer = Image.new("RGBA", (W, 60 * S), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        tw = ld.textlength(label, font=verdict)
        total = 40 * S + 14 * S + tw
        lx = (W - total) / 2
        ld.ellipse([lx, 10 * S, lx + 40 * S, 50 * S], fill=color)
        if mark == "x":
            ld.line([(lx + 13 * S, 23 * S), (lx + 27 * S, 37 * S)], fill=(255, 255, 255), width=5 * S)
            ld.line([(lx + 27 * S, 23 * S), (lx + 13 * S, 37 * S)], fill=(255, 255, 255), width=5 * S)
        else:
            ld.line([(lx + 11 * S, 31 * S), (lx + 18 * S, 38 * S), (lx + 30 * S, 22 * S)], fill=(255, 255, 255), width=5 * S, joint="curve")
        ld.text((lx + 54 * S, 12 * S), label, font=verdict, fill=color)
        img.alpha_composite(with_alpha(layer, a), (0, 384 * S))

    return img.convert("RGB").resize((640, 440), Image.LANCZOS)


def make_gif():
    out = f"{IS}/gif"
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    scene = gif_scene()
    fps = 15

    def state(s):
        if s < 1.5:
            return 0
        if s < 2.3:
            return ease((s - 1.5) / 0.8)
        if s < 4.2:
            return 1
        return 1 - ease((s - 4.2) / 0.4)

    for i in range(int(4.6 * fps)):
        gif_frame(state(i / fps), scene).save(f"{out}/{i:03d}.png")
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", f"{out}/%03d.png",
            "-vf", "split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle",
            "-loop", "0", f"{MEDYA}/dik-tut.gif",
        ],
        check=True,
    )


# ------------------------------------------------------------------ Video: ilk 2 saniye

S2 = 2
CW, CH = 540 * S2, 960 * S2
FPS = 30
SCENES = [(0.0, 2.4, "Kanca"), (2.4, 5.8, "Hikaye"), (5.8, 9.0, "Nerede")]
DUR = SCENES[-1][1]
XF = 0.25

rnd = random.Random(7)
STEAM = [
    dict(b=rnd.uniform(0.3, 3.0), xo=rnd.uniform(-230, 230), sp=rnd.uniform(240, 420), sz=rnd.uniform(60, 130), ph=rnd.uniform(0, 6.28))
    for _ in range(70)
]


def tag(base, text):
    f = font(34, BOLD)
    l, t, r, b = f.getbbox(text)
    w, h = r - l + 52, b - t + 30
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.rounded_rectangle([0, 0, w - 1, h - 1], radius=h // 2, fill=YELLOW + (255,))
    ld.text((26 - l, 15 - t), text, font=f, fill=INK)
    base.alpha_composite(layer, (64, 110))


def build_static():
    st = {}
    bg = gradient((CW, CH), (18, 12, 8), (44, 22, 13))
    st["kanca_bg"] = bg

    glow = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([140, 1420, 940, 1900], fill=(255, 120, 40, 150))
    st["glow"] = glow.filter(ImageFilter.GaussianBlur(120))

    pot = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pot)
    pd.rounded_rectangle([210, 1290, 870, 1650], radius=60, fill=(58, 54, 50))
    pd.rectangle([210, 1290, 870, 1380], fill=(58, 54, 50))
    pd.rectangle([250, 1330, 290, 1620], fill=(88, 82, 76))
    pd.rounded_rectangle([150, 1330, 220, 1370], radius=18, fill=(70, 65, 60))
    pd.rounded_rectangle([860, 1330, 930, 1370], radius=18, fill=(70, 65, 60))
    pd.ellipse([200, 1250, 880, 1330], fill=(96, 90, 84))
    pd.ellipse([230, 1262, 850, 1318], fill=(28, 24, 20))
    st["pot"] = pot

    lid = Image.new("RGBA", (760, 220), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lid)
    ld.chord([30, 60, 730, 260], 180, 360, fill=(120, 113, 105))
    ld.ellipse([30, 130, 730, 190], fill=(104, 98, 91))
    ld.rounded_rectangle([340, 40, 420, 80], radius=16, fill=(60, 56, 52))
    st["lid"] = lid

    wood = Image.new("RGBA", (CW, CH), (96, 56, 34, 255))
    wd = ImageDraw.Draw(wood)
    for y in range(0, CH, 260):
        wd.rectangle([0, y, CW, y + 6], fill=(70, 40, 24, 255))
    for i in range(220):
        y = rnd.randint(0, CH)
        wd.line([(0, y), (CW, y + rnd.randint(-20, 20))], fill=(84, 48, 28, 255), width=rnd.randint(1, 3))
    shade = gradient((CW, CH), (0, 0, 0), (0, 0, 0))
    shade.putalpha(gradient((1, CH), (200, 200, 200), (0, 0, 0)).convert("L").resize((CW, CH)))
    wood.alpha_composite(shade)
    st["wood"] = wood

    bowl = Image.new("RGBA", (980, 980), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bowl)
    bd.ellipse([20, 40, 960, 980], fill=(0, 0, 0, 90))
    bowl = bowl.filter(ImageFilter.GaussianBlur(24))
    bd = ImageDraw.Draw(bowl)
    bd.ellipse([30, 30, 950, 950], fill=CREAM + (255,))
    bd.ellipse([70, 70, 910, 910], fill=(236, 226, 206, 255))
    bd.ellipse([110, 110, 870, 870], fill=(222, 196, 146, 255))
    r2 = random.Random(3)
    strips = Image.new("RGBA", (980, 980), (0, 0, 0, 0))
    for _ in range(26):
        s = Image.new("RGBA", (150, 60), (0, 0, 0, 0))
        ImageDraw.Draw(s).rounded_rectangle([0, 0, 149, 59], radius=26, fill=(246, 234, 208, 235))
        s = s.rotate(r2.uniform(0, 180), expand=True, resample=Image.BICUBIC)
        ang, rad = r2.uniform(0, 6.28), r2.uniform(0, 280)
        strips.alpha_composite(s, (int(490 + rad * math.cos(ang) - s.width / 2), int(490 + rad * math.sin(ang) - s.height / 2)))
    bowl.alpha_composite(strips)
    bd = ImageDraw.Draw(bowl)
    for _ in range(140):
        ang, rad = r2.uniform(0, 6.28), r2.uniform(0, 330)
        x, y = 490 + rad * math.cos(ang), 490 + rad * math.sin(ang)
        c = (178, 40, 22, 255) if r2.random() < 0.7 else (70, 110, 50, 255)
        rr = r2.uniform(4, 9)
        bd.ellipse([x - rr, y - rr, x + rr, y + rr], fill=c)
    bd.rounded_rectangle([860, 380, 1000, 470], radius=40, fill=(170, 165, 158, 255))
    st["bowl"] = bowl

    red = Image.new("RGBA", (CW, CH), RED + (255,))
    n = noise((CW, CH), 22, 5)
    dark = Image.new("RGBA", (CW, CH), (60, 10, 0, 255))
    dark.putalpha(n.point(lambda v: max(0, v - 120) * 3))
    red.alpha_composite(dark)
    st["red"] = red

    sign = Image.new("RGBA", (860, 560), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sign)
    sd.rounded_rectangle([0, 0, 859, 559], radius=34, fill=CREAM + (255,))
    sd.rounded_rectangle([22, 22, 837, 537], radius=22, outline=INK, width=6)
    f1 = font(102, path=GEO)
    w = sd.textlength("KADİR USTA", font=f1)
    sd.text(((860 - w) / 2, 112), "KADİR USTA", font=f1, fill=INK)
    sd.line([(150, 286), (710, 286)], fill=RED, width=6)
    f2 = font(60, DEMI)
    w = sd.textlength("İŞKEMBE · ÇORBA", font=f2)
    sd.text(((860 - w) / 2, 316), "İŞKEMBE · ÇORBA", font=f2, fill=RED)
    cx = 430
    for i, x in enumerate([cx - 34, cx, cx + 34]):
        sd.line([(x + 10 * math.sin(j / 3 + i), 456 - j * 3.2) for j in range(14)], fill=INK, width=7, joint="curve")
    sd.chord([cx - 70, 400, cx + 70, 520], 0, 180, fill=RED)
    sd.rectangle([cx - 70, 458, cx + 70, 462], fill=RED)
    st["sign"] = sign
    return st


def steam_layer(u):
    small = Image.new("RGBA", (CW // 4, CH // 4), (0, 0, 0, 0))
    sd = ImageDraw.Draw(small)
    for p in STEAM:
        age = u - p["b"]
        if age <= 0 or age > 2.3:
            continue
        y = 1270 - 30 - p["sp"] * age
        x = 540 + p["xo"] * (0.6 + age * 0.3) + 50 * math.sin(age * 2.2 + p["ph"])
        r = p["sz"] * (1 + age * 0.9)
        a = int(140 * (1 - age / 2.3) * clamp(age * 4))
        sd.ellipse([(x - r) / 4, (y - r) / 4, (x + r) / 4, (y + r) / 4], fill=(255, 250, 244, a))
    return small.filter(ImageFilter.GaussianBlur(9)).resize((CW, CH), Image.BICUBIC)


def scene_kanca(u, st):
    img = st["kanca_bg"].copy()
    pulse = 0.75 + 0.25 * math.sin(u * 9) * math.sin(u * 5.3)
    img.alpha_composite(with_alpha(st["glow"], pulse))
    fl = Image.new("RGBA", (CW // 4, 120), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fl)
    for i in range(9):
        x = 70 + i * 18 + 4 * math.sin(u * 13 + i)
        h = 46 + 18 * math.sin(u * 17 + i * 2.1)
        fd.ellipse([x - 12, 100 - h, x + 12, 104], fill=(255, 150 + (i % 3) * 30, 40, 220))
    img.alpha_composite(fl.filter(ImageFilter.GaussianBlur(3)).resize((CW, 480), Image.BICUBIC), (0, 1420))
    img.alpha_composite(st["pot"])

    lift = ease((u - 0.2) / 0.55)
    lid = st["lid"].rotate(-28 * lift, expand=True, resample=Image.BICUBIC)
    paste_center(img, lid, 540 + 430 * lift, 1250 - 190 * lift)
    if u > 0.3:
        img.alpha_composite(steam_layer(u))

    tag(img, "KANCA · İLK 2 SANİYE")
    pop(img, "Sabah 5.", font(200, HEAVY), 540, 560, u - 0.2)
    pop(img, "Kazan çoktan", font(108, HEAVY), 540, 800, u - 0.8)
    pop(img, "kaynıyor.", font(108, HEAVY), 540, 930, u - 0.9)
    return img


def scene_hikaye(u, st):
    img = st["wood"].copy()
    z = 1.0 + 0.07 * clamp(u / 3.4)
    bowl = st["bowl"].rotate(4 * u, resample=Image.BICUBIC)
    bowl = bowl.resize((int(bowl.width * z), int(bowl.height * z)), Image.BILINEAR)
    paste_center(img, bowl, 540, 1180)
    tag(img, "HİKAYE")
    pop(img, "1994'ten beri", font(118, DEMI), 540, 430, u - 0.15)
    pop(img, "aynı tarif.", font(176, HEAVY), 540, 600, u - 0.7)
    return img


def scene_nerede(u, st):
    img = st["red"].copy()
    p = ease_out_back(clamp(u / 0.4))
    sign = st["sign"]
    s = 0.86 + 0.14 * p
    paste_center(img, with_alpha(sign.resize((int(sign.width * s), int(sign.height * s)), Image.LANCZOS), ease(u / 0.2)), 540, 800)
    tag(img, "NEREDE?")
    pop(img, "Sabah 6 · Gece 2", font(92, BOLD), 540, 1210, u - 0.55, fill=CREAM)
    pop(img, "Çarşı içi, Belediye karşısı", font(60, MED), 540, 1320, u - 0.85, fill=CREAM, shadow=6)
    if u > 1.3:
        k = ease((u - 1.3) / 0.25)
        pulse = 1 + 0.045 * math.sin((u - 1.3) * 7)
        f = font(64, BOLD)
        tw = f.getlength("Takip et")
        w, h = int(tw + 120), 128
        btn = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        bd = ImageDraw.Draw(btn)
        bd.rounded_rectangle([0, 0, w - 1, h - 1], radius=h // 2, fill=YELLOW + (255,))
        l, t, r, b = f.getbbox("Takip et")
        bd.text(((w - (r - l)) / 2 - l, (h - (b - t)) / 2 - t), "Takip et", font=f, fill=INK)
        btn = btn.resize((int(w * pulse), int(h * pulse)), Image.LANCZOS)
        paste_center(img, with_alpha(btn, k), 540, 1520)
    return img


SCENE_FN = [scene_kanca, scene_hikaye, scene_nerede]


def timeline(img, s):
    layer = Image.new("RGBA", (CW, 140), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    x0, x1 = 64, CW - 64
    f = font(30, DEMI)
    for a, b, name in SCENES:
        xa = x0 + (x1 - x0) * a / DUR + 6
        xb = x0 + (x1 - x0) * b / DUR - 6
        ld.rounded_rectangle([xa, 20, xb, 34], radius=7, fill=(255, 255, 255, 80))
        k = clamp((s - a) / (b - a))
        if k > 0:
            ld.rounded_rectangle([xa, 20, xa + max(14, (xb - xa) * k), 34], radius=7, fill=(255, 255, 255, 255))
        active = a <= s < b
        ld.text((xa, 52), name, font=f, fill=(255, 255, 255, 255 if active else 140))
    img.alpha_composite(layer, (0, CH - 190))


def video_frame(s, st):
    idx = next(i for i, (a, b, _) in enumerate(SCENES) if s < b or i == len(SCENES) - 1)
    a, b, _ = SCENES[idx]
    img = SCENE_FN[idx](s - a, st)
    if idx + 1 < len(SCENES) and s > b - XF:
        nxt = SCENE_FN[idx + 1](s - SCENES[idx + 1][0], st)
        img = Image.blend(img, nxt, ease((s - (b - XF)) / XF))
    timeline(img, s)
    return img.convert("RGB").resize((540, 960), Image.LANCZOS)


def make_video():
    out = f"{IS}/video"
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    st = build_static()
    total = int(DUR * FPS)
    for i in range(total):
        s = i / FPS
        frame = video_frame(s, st)
        frame.save(f"{out}/{i:04d}.png")
        if i == int(1.6 * FPS):
            frame.save(f"{MEDYA}/ilk-iki-saniye.jpg", quality=86)
        if i % 60 == 0:
            print(f"  video {i}/{total}", flush=True)
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{out}/%04d.png",
            "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", "23",
            "-movflags", "+faststart", "-an", f"{MEDYA}/ilk-iki-saniye.mp4",
        ],
        check=True,
    )


# ------------------------------------------------------------------ İkonlar


def make_icons():
    N = 1024
    img = Image.new("RGBA", (N, N), RED + (255,))
    d = ImageDraw.Draw(img)
    cx = N / 2
    for i, x in enumerate([cx - 150, cx, cx + 150]):
        pts = [(x + 34 * math.sin(j / 5 + 0.4), 470 - j * 7.5) for j in range(36)]
        d.line(pts, fill=CREAM, width=48, joint="curve")
        d.ellipse([pts[0][0] - 24, pts[0][1] - 24, pts[0][0] + 24, pts[0][1] + 24], fill=CREAM)
        d.ellipse([pts[-1][0] - 24, pts[-1][1] - 24, pts[-1][0] + 24, pts[-1][1] + 24], fill=CREAM)
    d.chord([cx - 330, 330, cx + 330, 830], 0, 180, fill=CREAM)
    d.rounded_rectangle([cx - 150, 855, cx + 150, 905], radius=25, fill=CREAM)
    rgb = img.convert("RGB")
    rgb.resize((180, 180), Image.LANCZOS).save(f"{PUBLIC}/apple-touch-icon.png")
    rgb.resize((192, 192), Image.LANCZOS).save(f"{PUBLIC}/icon-192.png")
    rgb.resize((512, 512), Image.LANCZOS).save(f"{PUBLIC}/icon-512.png")


if __name__ == "__main__":
    os.makedirs(IS, exist_ok=True)
    what = sys.argv[1:] or ["ikon", "gif", "video"]
    if "ikon" in what:
        make_icons()
        print("ikonlar tamam")
    if "gif" in what:
        make_gif()
        print("gif tamam")
    if "video" in what:
        make_video()
        print("video tamam")
