"""Restore the original 96 ZIP files from the project-archive release (Python 3.9+)."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import time
import urllib.request
import zlib

URL = "https://github.com/linezuhaichao-debug/web-Ninja-NEW/releases/download/project-archive/"
INDEX = "06649a721b121ef4ce99ff3bd3ce2fba052a52287718e428e373ee357b578772"
ROOT = Path(__file__).resolve().parent


def digest(path):
    result = hashlib.sha256()
    with path.open("rb") as stream:
        for data in iter(lambda: stream.read(1024 * 1024), b""):
            result.update(data)
    return result.hexdigest()


def fetch(cache, name, expected):
    path = cache / name
    if path.is_file() and digest(path) == expected:
        return path
    if path.exists():
        raise ValueError("缓存校验失败，请移走后重试 " + str(path))
    for attempt in range(3):
        print("下载", name, flush=True)
        part = path.with_suffix(".partial")
        try:
            with urllib.request.urlopen(URL + name, timeout=120) as src, part.open("wb") as dst:
                shutil.copyfileobj(src, dst, 1024 * 1024)
            if digest(part) != expected:
                raise ValueError("下载校验失败 " + name)
            part.replace(path)
            return path
        except (OSError, ValueError):
            if attempt == 2:
                raise
            time.sleep(3)


def restore(cache, output, root):
    cache.mkdir(parents=True, exist_ok=True)
    index = fetch(cache, "archive-index.zlib", INDEX)
    archives, chunks, parts, empty_dirs = json.loads(zlib.decompress(index.read_bytes()))
    for folder in empty_dirs:
        (output / folder).mkdir(parents=True, exist_ok=True)
    checked = {}
    for number, (name, (size, expected, sequence)) in enumerate(archives.items(), 1):
        target = output / name
        print(f"[{number}/{len(archives)}] {name}", flush=True)
        if target.exists():
            if digest(target) != expected:
                raise FileExistsError(f"同名文件内容不同，已保留 {target}")
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as dst:
            temp = Path(dst.name)
            try:
                for key in sequence:
                    chunk = chunks[key]
                    if isinstance(chunk, str):
                        dst.write(base64.b64decode(chunk))
                        continue
                    source, offset, length = chunk
                    if isinstance(source, int):
                        part = f"archive-{source:03d}.bin"
                        if part not in checked:
                            checked[part] = fetch(cache, part, parts[part][1])
                        path = checked[part]
                    else:
                        path = root / source
                    with path.open("rb") as src:
                        src.seek(offset)
                        dst.write(src.read(length))
                dst.close()
                if temp.stat().st_size != size or digest(temp) != expected:
                    raise ValueError("还原校验失败，请检查工程文件版本 " + name)
                temp.rename(target)
            finally:
                dst.close()
                temp.unlink(missing_ok=True)
    print(f"{len(archives)} 个 ZIP 文件均通过 SHA-256 校验。")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="按原路径恢复历史压缩包，已有的同名文件会先校验。")
    parser.add_argument("--cache", type=Path, default=ROOT / ".archive-cache")
    parser.add_argument("--output", type=Path, default=ROOT)
    args = parser.parse_args()
    restore(args.cache, args.output, ROOT)
