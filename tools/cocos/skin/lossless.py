"""无损重压 Cocos 的 PNG。默认仅统计，传 --apply 才写回。

python -m pip install --target cocos/local/pngTools pyoxipng==9.1.1 Pillow
python tools/cocos/skin/lossless.py --apply
node tests/cocos/lossless.cjs
"""
import argparse
import sys
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile
from zlib import crc32

ROOT = Path(__file__).resolve().parents[3] / "cocos"
ASSETS = ROOT / "assets"
sys.path.insert(0, str(ROOT / "local/pngTools"))
import oxipng
from PIL import Image


def chunks(data):
    """解析 PNG 字节流，逐块返回类型和含原始 CRC 的完整数据，拒绝损坏的缓存。"""
    if not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("PNG 文件头无效")
    pos = 8
    while pos < len(data):
        end = pos + 12 + int.from_bytes(data[pos:pos + 4], "big")
        block = data[pos:end]
        if end > len(data) or crc32(block[4:-4]) != int.from_bytes(block[-4:], "big"):
            raise ValueError("PNG 数据块损坏")
        yield block[4:8], block
        pos = end


def pixels(data):
    """从原始 PNG 返回尺寸和未预乘 RGBA。保留完全透明区域的 RGB，禁止把 16 位降为 8 位。"""
    if data[24] > 8:
        raise ValueError("当前校验仅支持每通道至多 8 位的 PNG")
    with Image.open(BytesIO(data)) as image:
        if image.is_animated:
            raise ValueError("请单独处理动态 PNG")
        return image.size, image.convert("RGBA").tobytes()


def preserve(source, candidate):
    """检查候选编码与原图。色表和透明索引可同步重排，其余附加块必须原样保留。"""
    encoding = {b"IHDR", b"PLTE", b"tRNS", b"IDAT", b"IEND"}
    meta = [block for kind, block in chunks(source) if kind not in encoding]
    blocks = list(chunks(candidate))
    # oxipng 会重新压缩 ICC 配置。还原原始块及 CRC，连色彩配置的压缩字节也保持不变。
    profile = next((block for block in meta if block[4:8] == b"iCCP"), None)
    if profile:
        blocks = [(kind, profile if kind == b"iCCP" else block) for kind, block in blocks]
    if [block for kind, block in blocks if kind not in encoding] != meta:
        raise ValueError("PNG 附加块不一致")
    result = source[:8] + b"".join(block for _, block in blocks)
    if pixels(source) != pixels(result):
        raise ValueError("PNG 尺寸或 RGBA 像素不一致")
    return result


def optimize(path, cache, apply):
    """压缩单张 PNG，可复用同相对路径的候选文件。仅在验证通过且更小时原子替换，返回节省的字节数。"""
    source = path.read_bytes()
    cached = cache / path.relative_to(ASSETS) if cache else None
    if cached and cached.is_file():
        candidate = cached.read_bytes()
    else:
        candidate = oxipng.optimize_from_memory(source, level=4, optimize_alpha=False,
                                                strip=oxipng.StripChunks.none())
    if len(candidate) >= len(source):
        return 0
    result = preserve(source, candidate)
    saved = max(0, len(source) - len(result))
    if saved and apply:
        with NamedTemporaryFile(dir=path.parent, suffix=".tmp", delete=False) as temp:
            temp.write(result)
        pending = Path(temp.name)
        try:
            if source != path.read_bytes():
                raise RuntimeError("压缩期间源文件已更新")
            pending.replace(path)
        finally:
            pending.unlink(missing_ok=True)
    return saved


def main():
    """遍历 Cocos 图片，输出各文件和总计节省的字节数。遇到校验失败时退出并报告文件。"""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="写回通过校验且更小的 PNG")
    parser.add_argument("--cache", type=Path, help="复用此前压缩的候选目录，仍会逐张核验")
    args = parser.parse_args()
    saved = []
    for path in sorted(ASSETS.rglob("*.png")):
        try:
            value = optimize(path, args.cache, args.apply)
        except Exception as error:
            raise RuntimeError(f"{path}: {error}") from error
        saved.append(value)
        print(path.relative_to(ASSETS), value, flush=True)
    print("已写回" if args.apply else "可优化", sum(bool(v) for v in saved), "/", len(saved),
          "节省", sum(saved), "字节")


if __name__ == "__main__":
    main()
