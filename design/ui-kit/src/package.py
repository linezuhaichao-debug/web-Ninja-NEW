"""打包美术源文件与 Unity 交付件，校验全部归档条目。"""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json, hashlib
kit=Path(__file__).resolve().parents[1]
root=kit.parents[1]
out=root/'output'
out.mkdir(exist_ok=True)
sprites=json.loads((kit/'Manifest/sprites.json').read_text(encoding='utf8'))['sprites']
for source in (False,True):
    target=out/('NinjaWars-UI-Kit-Source.zip' if source else 'NinjaWars-UI-Kit-Unity.zip')
    paths=[p for p in kit.rglob('*') if p.is_file() and '__pycache__' not in p.parts and (source or p.relative_to(kit).parts[0] in ['Unity','Manifest','Proof','index.html','README.md'])]
    if source:
        paths += [root/name for name in ['art.js','combatRig.js','assets/brush.woff2','assets/OFL.txt','assets/badges.png','assets/faces.png','assets/skills.png','assets/combat.png']]
        paths += [kit.parent/'ui-spec'/file for file in ['README.md','tokens.json','check-batch.py','measurements.json','families.csv','phones.csv']]
    prefix=root if source else kit
    with ZipFile(target,'w',compression=ZIP_DEFLATED,compresslevel=2) as archive:
        for p in sorted(paths):archive.write(p,p.relative_to(prefix).as_posix())
    with ZipFile(target) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist())==len(set(archive.namelist()))
        for r in sprites:
            name=('design/ui-kit/' if source else '')+'Unity/Assets/MoonriseUI/'+r['category']+'/'+r['file']
            assert name+'.meta' in archive.namelist() and hashlib.sha256(archive.read(name)).hexdigest()==r['sha256']
        print(target.name,len(paths),round(target.stat().st_size/1048576,1),'MiB')
