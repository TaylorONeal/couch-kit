"""Shrinks docs/images to 1280 px wide and drops every metadata chunk.
Run after scripts/render-mocks.mjs:  python3 scripts/shrink-images.py"""
import pathlib
from PIL import Image

for path in sorted(pathlib.Path(__file__).resolve().parent.parent.joinpath("docs/images").glob("*.png")):
    im = Image.open(path).convert("RGB")
    if im.width > 1280:
        im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
    clean = Image.new("RGB", im.size)
    clean.paste(im)
    clean.save(path, optimize=True)
    print(f"{path.name}: {path.stat().st_size // 1024} KB")
