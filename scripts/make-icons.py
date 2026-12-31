"""アプリのアイコンを、ロゴの元の絵（正方形の JPG）から作る。

    python3 scripts/make-icons.py <元の絵.jpg>

元の絵の正本は、Google ドライブの「ロゴまとめ／07_LOG-RA」にある
「LOG-RA_ロゴ_アイコン用_正方形_グラップル.jpg」。絵の形と色は変えず、
大きさ・角の丸み・置き場所だけを整える。Pillow が要る。
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'icons'
src = Image.open(sys.argv[1]).convert('RGB')
assert src.width == src.height, '正方形の絵を渡してください'
W = src.width


def fit(im, size):
    return im.resize((size, size), Image.LANCZOS)


def rounded(im, size, ratio=0.22):
    k = 4
    mask = Image.new('L', (size * k, size * k), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * k - 1, size * k - 1), size * k * ratio, fill=255)
    out = fit(im, size).convert('RGBA')
    out.putalpha(mask.resize((size, size), Image.LANCZOS))
    return out


# Android は丸などの形に切り抜く。中心から半径40%の円に主役を収めるため、
# 絵を4%だけ上へ寄せ、空いた下の帯は、元の絵の下端の地の色を折り返して埋める。
shift = round(W * 0.04)
maskable = Image.new('RGB', (W, W))
maskable.paste(src.crop((0, shift, W, W)), (0, 0))
band = src.crop((0, W - shift, W, W)).transpose(Image.FLIP_TOP_BOTTOM)
maskable.paste(band, (0, W - shift))

rounded(src, 192).save(OUT / 'icon-192.png', optimize=True)
rounded(src, 512).save(OUT / 'icon-512.png', optimize=True)
fit(maskable, 512).save(OUT / 'icon-maskable-512.png', optimize=True)
fit(src, 180).save(OUT / 'apple-touch-icon.png', optimize=True)  # 角は iPhone が丸める
rounded(src, 64).save(OUT / 'favicon.png', optimize=True)
