"""Génère les icônes de l'application (écran d'accueil) dans public/icons/.

Usage : python3 scripts/make-icons.py   (nécessite Pillow)
Dessin : bulle de BD blanche avec « BD » sur fond orange (couleur d'accent du site).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ACCENT = "#c2410c"
FONT = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
S = 1024  # dessin en grand puis réduction, pour un rendu net


def draw(maskable: bool) -> Image.Image:
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, S, S], fill=ACCENT)  # plein cadre : Android découpe lui-même
        scale = 0.62  # tient dans la zone sûre (cercle de 80 %)
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=ACCENT)
        scale = 0.7
    w = S * scale
    x0, y0 = (S - w) / 2, (S - w * 0.92) / 2  # bulle + pointe centrées
    bw, bh = w, w * 0.72
    d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=int(bw * 0.2), fill="white")
    # Pointe de la bulle
    tx = x0 + bw * 0.26
    d.polygon([(tx, y0 + bh - 2), (tx + bw * 0.2, y0 + bh - 2), (tx - bw * 0.04, y0 + bh + bw * 0.2)], fill="white")
    font = ImageFont.truetype(FONT, int(bh * 0.62))
    d.text((x0 + bw / 2, y0 + bh / 2), "BD", font=font, fill=ACCENT, anchor="mm")
    return img


def save(img: Image.Image, size: int, name: str, opaque: bool = False) -> None:
    out = img.resize((size, size), Image.LANCZOS)
    if opaque:
        bg = Image.new("RGB", out.size, ACCENT)
        bg.paste(out, mask=out.split()[3])
        out = bg
    out.save(OUT / name, optimize=True)


OUT.mkdir(parents=True, exist_ok=True)
any_icon, mask_icon = draw(False), draw(True)
save(any_icon, 192, "icon-192.png")
save(any_icon, 512, "icon-512.png")
save(mask_icon, 192, "maskable-192.png", opaque=True)
save(mask_icon, 512, "maskable-512.png", opaque=True)
save(mask_icon, 180, "apple-touch-icon.png", opaque=True)  # iOS arrondit lui-même
save(any_icon, 64, "favicon-64.png")
