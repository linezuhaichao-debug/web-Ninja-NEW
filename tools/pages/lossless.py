"""网页构建时以无损 WebP 封装 PNG，逐字节核对解码后的 RGBA。需要 Pillow 10+。"""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import sys

from PIL import Image


def compress(name):
    src = Path("assets", name + ".png")
    target = output / (name + ".webp")
    with Image.open(src) as image:
        rgba = image.convert("RGBA")
        buf = BytesIO()
        rgba.save(buf, "WEBP", lossless=True, exact=True, quality=90, method=5)
        encoded = buf.getvalue()
    with Image.open(BytesIO(encoded)) as decoded:
        if decoded.size != rgba.size or decoded.convert("RGBA").tobytes() != rgba.tobytes():
            raise ValueError(f"{src}: 无损校验失败")
    target.write_bytes(encoded)
    print(f"{src}: {src.stat().st_size} -> {len(encoded)} RGBA OK", flush=True)


if __name__ == "__main__":
    output = Path(sys.argv[1])
    output.mkdir(exist_ok=True, parents=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(compress, sys.argv[2:]))
