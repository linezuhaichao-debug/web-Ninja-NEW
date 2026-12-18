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
assert len(guids) == len(set(guids)) == 470
assert len(rows) == len(set(r["id"] for r in rows)) == 443
for r in rows:
    path = root / "Unity/Assets" / r["pack"] / r["category"] / r["file"]
    assert hashlib.sha256(path.read_bytes()).hexdigest() == r["sha256"]
    assert path.with_suffix(".png.meta").exists()
    if r["pack"] == "MoonriseSummon":
        assert path.read_bytes() == (root.parent / "07-summon" / path.relative_to(root)).read_bytes()
with (root / "Proof/unity-results.csv").open(encoding="utf-8-sig") as f:
    imported = list(csv.DictReader(f))
    assert len(imported) == len(rows) and sum(int(row["meshTests"]) for row in imported) == 587
    for sprite, row in zip(rows,imported):
        assert sprite["id"] == row["id"] and sprite["px"] == list(map(int,(row["width"],row["height"])))
for width in ("360","390"):
    assert len(list((root / "Proof" / width).glob("*.png"))) == 48
for folder in ("Original","Pairs"):
    assert len(list((root / "Proof" / folder).glob("*"))) == 48
assert "异常" not in (root / "Proof/key-ratios.csv").read_text(encoding="utf-8-sig")
prev = zipfile.ZipFile(out / "NinjaWars-Moonrise-10-Unity.zip")
assert len(json.loads((root / "Proof/battle-variants.json").read_text(encoding="utf-8"))) == 32
cost_checks = json.loads((root / "Proof/cost-check.json").read_text(encoding="utf-8"))
assert len(cost_checks["result"]) == 48 and len(cost_checks["cases"]) >= 13
polish = json.loads((root / "Proof/polish-check.json").read_text(encoding="utf-8"))
assert len(polish["rank"]) == 38 and len(polish["buttons"]) == 16
assert min(g for r in polish["locked"] for g in r["gaps"]) >= 4
details = ("Proof/equipment.png","Proof/spirit.png","Proof/star-length.png","Proof/polish-check.json")
check=json.loads((root / "Proof/assembly-check.json").read_text(encoding="utf-8"))
assert len(check["checks"]) == 60 and len(check["materials"]) == 4
assert min(n for r in check["gaps"] for n in r["padding"]) >= 6
details += ("Proof/assembly-check.json","Proof/utility.png","utility.json")
details += tuple("Proof/"+prefix+"-"+screen+".png" for prefix in ("compare","change") for screen in ("05C","05R","06C","06R"))
journey=json.loads((root / "Proof/journey-check.json").read_text(encoding="utf-8"))
assert len(journey)==10 and len([r for r in rows if r["id"].startswith("road.")])==30
details += ("Proof/journey.png","Proof/journey-gray.png","Proof/journey-check.json","Source/journey-prompts.json")
numbers=json.loads((root / "Proof/numbers-check.json").read_text(encoding="utf-8"))
assert len(numbers["draws"])==96 and len(numbers["teams"])==36 and len(numbers["guides"])==2
assert len([r for r in rows if r["id"].startswith("guide.")])==11
details += ("Proof/numbers-check.json","Proof/numbers.png","Proof/formation.png")
tomes=json.loads((root / "Proof/tomes-check.json").read_text(encoding="utf-8"))
assert len(tomes["test"])==6 and len(tomes["routes"])==4
assert len([r for r in rows if r["id"].startswith("tome.")])==8
details += ("Proof/tomes-check.json","Proof/tomes.png","Proof/tomes-two.png")
recap=json.loads((root / "Proof/recap-check.json").read_text(encoding="utf-8"))
assert len(recap)==8 and len([r for r in rows if r["id"].startswith("recap.")])==19
details += ("Proof/recap-check.json","Proof/results.png","Proof/empty-book.png")
spins=json.loads((root / "Proof/spin-check.json").read_text(encoding="utf-8"))
assert len(spins["routes"])==16 and len(spins["history"])==120
assert max(case["seen"] for case in spins["cases"])==80
assert len(spins["scrollStarts"])==6 and len(spins["widths"])==2 and spins["minDiamondGap"]>=10
assert all(case["seen"]==case["count"] for case in spins["cases"]+spins["history"])
details += ("Proof/spin-check.json","Proof/spin-overview.png","Proof/spin-capacity.png","Proof/spin-directions.png","spin-samples.json")
assert all((root / rel).is_file() for rel in details)
trim_ids="collection gearName transfer wash rays inkName inset statRow gain inkShort materialBar choice material picked empty formation position".split()
changed={"trim."+name for name in ("toolbar","round","switch","menu","check")}
extra=changed | {"trim."+k for k in trim_ids} | {"detail.back","glyph.expand"}
def same_guid(name):
    assert re.search(rb"^guid: (\w+)", prev.read(name), re.M)[1] == re.search(rb"^guid: (\w+)", (root / "Unity" / name).read_bytes(), re.M)[1]
for mode in ("Details","Lettering","Pairs","Delta","Unity","Complete"):
    target = out / ("NinjaWars-Moonrise-10k.1-" + mode + ".zip")
    files = []
    for p in root.rglob("*"):
        if not p.is_file() or "__pycache__" in p.parts: continue
        rel = p.relative_to(root).as_posix()
        if rel in ("Fonts/MoonriseNumerals-Bold.ttf", "Fonts/OFL.txt") and mode != "Pairs":
            files.append((p,rel))
            continue
        if mode == "Details":
            if rel.startswith("Unity/Assets/") and (p.name.startswith(("mount.","spirit.","road.","guide.","tome.","recap.")) or p.name=="Scenes.meta" or p.name.split(".png")[0] in extra):
                files.append((p,rel.removeprefix("Unity/")))
            elif rel in details or rel in ("组合说明.md","文字规范.md","Proof/layout.json","sprites.json","Source/OFL.txt"):
                files.append((p,rel))
            continue
        if mode == "Lettering":
            if "/Lettering/" in rel and rel.startswith("Unity/Assets/"):
                files.append((p,rel.removeprefix("Unity/")))
            elif rel in ("combat.json","组合说明.md","Proof/type.png","Proof/action.png","Source/OFL.txt","Proof/spirit.png") or (rel.startswith("Unity/Assets/") and any(v in p.name for v in ("art.spin.png","detail.counter.png","Lettering.meta","trim.heart.png","trim.levelUp.png","nav.battle.png"))):
                files.append((p,rel.removeprefix("Unity/")))
            continue
        if mode == "Pairs":
            if rel.startswith("Proof/Pairs/") or rel in details or rel in ("Proof/checklist.csv","Proof/typography.png","Proof/level.png","Proof/costs.png","Proof/cost-states.png"):
                files.append((p,rel.removeprefix("Proof/")))
            continue
        if mode != "Complete" and not (rel.startswith("Unity/") or rel in details or rel in ("Source/OFL.txt","combat.json","组合说明.md","Proof/battle-variants.json","Proof/type-check.json","Proof/cost-check.json","Proof/typography.png","Proof/level.png","Proof/costs.png","Proof/cost-states.png","文字规范.md","index.csv","sprites.json","screens.json","Proof/unity-results.csv","Proof/hits.csv","Proof/key-ratios.csv","Proof/control-sizes.csv","Proof/checklist.csv","Proof/screen-list.csv","Proof/layout.json","Unity.md")): continue
        if mode == "Delta" and rel.startswith("Unity/"):
            name = rel.removeprefix("Unity/")
            if name in prev.namelist():
                base = prev.read(name)
                if name.endswith(".meta"):
                    same_guid(name)
                    if base == p.read_bytes() and p.name.split(".png")[0] not in changed:
                        continue
                elif base == p.read_bytes():
                    continue
                else:
                    assert name in {"Assets/MoonriseArt/Details/"+k+".png" for k in changed}, name
                    same_guid(name+".meta")
        if mode != "Complete": rel = rel.removeprefix("Unity/")
        files.append((p,rel))
    if mode == "Delta":
        assert len([1 for _,n in files if n.startswith("Assets/") and n.endswith(".png")]) == 153
    if mode == "Lettering":
        assert len([1 for _,n in files if n.startswith("Assets/") and n.endswith(".png")]) == 39
    if mode == "Details":
        assert len([n for _,n in files if n.startswith("Assets/") and n.endswith(".png")]) == 117
    if mode in ("Details","Delta","Unity"):
        names={name for _,name in files}
        for name in names:
            if name.endswith(".png") and name.startswith("Assets/"):
                assert name+".meta" in names, name
    with zipfile.ZipFile(target,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=5) as archive:
        for p,rel in sorted(files):
            archive.write(p,rel,compress_type=zipfile.ZIP_STORED if p.suffix in (".png",".jpg",".woff2") else zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(target) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist()) == len(files)
    print(target.name, len(files), target.stat().st_size, flush=True)
