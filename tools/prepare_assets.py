"""Prepare visual assets from the challenge pack.

- Badam logo: cropped, transparent background, red and white variants -> site/img/badam_logo_{red,white}.png
- Photos of Poznań used on the slides (USED_PHOTOS): JPEG, longer side 1600 px, ASCII file names, EXIF orientation baked in -> site/img/photos/

Run: uv run python -I tools/prepare_assets.py   (macOS: uses `sips`, which also reads HEIC)
"""
import pathlib
import re
import subprocess
import unicodedata

from PIL import Image, ImageChops, ImageOps

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / "2026-11 _ Dane miejskie - Poznań _ Klub Języka Danych"
OUT = ROOT / "site/img"
LOGO_SRC = SRC / "Identyfikacja wizualna Badam i zasady dostępności cyfrowej/Badam_Logo.png"
PHOTOS_SRC = SRC / "Zdjęcia Poznania do wykorzystania"
# only the photos used in site/js/content.js are published; add a slug here to use another one
USED_PHOTOS = {"rower", "warta", "ck-zamek-jesien-2025", "jezioro-maltanskie-wiosna-2026-6", "panorama-poznania"}


def slug(text: str) -> str:
    """ASCII file name: 'Jezioro Maltańskie (6)' -> 'jezioro-maltanskie-6'."""
    text = unicodedata.normalize("NFKD", text.replace("ł", "l").replace("Ł", "L")).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def build_logos() -> None:
    # alpha = "distance from white", colour fixed to the brand red #ED1C24 or white
    img = Image.open(LOGO_SRC).convert("RGB")
    inverted = ImageChops.invert(img.convert("L"))  # white -> 0, red -> high
    peak = max(1, inverted.getextrema()[1])
    alpha = inverted.point(lambda v: min(255, int(v * 255 / peak)))
    alpha = alpha.crop(alpha.point(lambda v: 255 if v > 8 else 0).getbbox())
    for name, rgb in {"badam_logo_red.png": (237, 28, 36), "badam_logo_white.png": (255, 255, 255)}.items():
        logo = Image.new("RGBA", alpha.size, rgb + (0,))
        logo.putalpha(alpha)
        logo.save(OUT / name)
    print("logo", alpha.size)


def build_photos() -> None:
    (OUT / "photos").mkdir(parents=True, exist_ok=True)
    for src in sorted(PHOTOS_SRC.iterdir()):
        if src.suffix.lower() not in {".jpg", ".jpeg", ".heic"} or slug(src.stem) not in USED_PHOTOS:
            continue
        dst = OUT / "photos" / f"{slug(src.stem)}.jpg"
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "82", "-Z", "1600", str(src),
                        "--out", str(dst)], check=True, capture_output=True)
        # bake the EXIF orientation into the pixels – not every browser or social network honours the EXIF tag
        with Image.open(dst) as photo:
            fixed = ImageOps.exif_transpose(photo)
            fixed.load()
        fixed.save(dst, quality=85)
        print(f"{src.name} -> {dst.name}")


if __name__ == "__main__":
    build_logos()
    build_photos()
