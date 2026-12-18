"""Package and verify existing PNG files. No image changes."""
import csv
import json
import hashlib
import re
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root.parents[2] / "output"
out.mkdir(exist_ok=True)
rows = json.loads((root / "sprites.json").read_text(encoding="utf-8"))["sprites"]
guids = []
for file in (root / "Unity").rglob("*.meta"):
    guids.append(re.search(r"^guid: (\w+)", file.read_text(), flags=re.M)[1])
assert len(guids) == len(set(guids)) == 243
assert len(rows) == len(set(r["id"] for r in rows)) == 224
for r in rows:
    path = root / "Unity/Assets" / r["pack"] / r["category"] / r["file"]
    assert hashlib.sha256(path.read_bytes()).hexdigest() == r["sha256"]
    assert path.with_suffix(".png.meta").exists()
    if r["pack"] == "MoonriseSummon":
        assert path.read_bytes() == (root.parent / "07-summon" / path.relative_to(root)).read_bytes()
with (root / "Proof/unity-results.csv").open(encoding="utf-8-sig") as f:
    imported = list(csv.DictReader(f))
    assert len(imported) == len(rows) and sum(int(row["meshTests"]) for row in imported) == 358
    for sprite, row in zip(rows,imported):
        assert sprite["id"] == row["id"] and sprite["px"] == list(map(int,(row["width"],row["height"])))
for width in ("360","390"):
    assert len(list((root / "Proof" / width).glob("*.png"))) == 48
for mode in ("Unity","Complete","Delta"):
    target = out / ("NinjaWars-Moonrise-09-" + mode + ".zip")
    files = []
    for p in root.rglob("*"):
        if not p.is_file() or "__pycache__" in p.parts: continue
        rel = p.relative_to(root).as_posix()
        if mode != "Complete" and not (rel.startswith("Unity/") or rel in ("index.csv","sprites.json","screens.json","Proof/unity-results.csv","Proof/hits.csv","Proof/key-ratios.csv","Proof/screen-list.csv","Proof/layout.json","Unity.md")): continue
        if mode == "Delta" and rel.startswith("Unity/"):
            old = root.parent / "08-moonrise" / rel
            if old.is_file():
                if old.read_bytes() == p.read_bytes():
                    continue
                assert rel.endswith(".meta")
                assert re.search(r"^guid: (\w+)", old.read_text(), re.M)[1] == re.search(r"^guid: (\w+)", p.read_text(), re.M)[1]
        if mode != "Complete": rel = rel.removeprefix("Unity/")
        files.append((p,rel))
    with zipfile.ZipFile(target,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=5) as archive:
        for p,rel in sorted(files):
            archive.write(p,rel,compress_type=zipfile.ZIP_STORED if p.suffix in (".png",".jpg",".woff2") else zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(target) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist()) == len(files)
    print(target.name, len(files), target.stat().st_size)
