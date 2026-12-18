"""只读校验 PNG、Unity 导入结果和清单，生成供美术核对的 CSV。"""
import csv, hashlib, json, re, runpy
from pathlib import Path
from PIL import Image
base=Path(__file__).resolve().parents[1]
data=base/'Manifest'
assets=base/'Unity/Assets/MoonriseUI'
def read(name):
    return json.loads((data/(name+'.json')).read_text(encoding='utf8'))
checks=runpy.run_path(str(base.parent/'ui-spec/check-batch.py'))
f=checks['families']
for key,item in read('parts').items():
    assert key not in f and item['method'] in ['cover','alpha']
    if item['parent']: assert item['parent'] in f
    f[key]=item
rows=read('sprites')['sprites']
report={r['id']:r for r in csv.DictReader((base/'Proof/unity-results.csv').read_text(encoding='utf-8-sig').splitlines())}
assert len(report)==len(rows)==len(list(assets.rglob('*.png')))
checks['check'](rows,None)
for folder in ['Common','Icons','Special','Scenes']:
    batch=read(folder)
    assert batch==[r for r in rows if r['category']==folder]
    checks['check'](batch,assets/folder)
guids=set()
for file in assets.parent.rglob('*.meta'):
    assert file.with_suffix('').exists()
    guid=re.search(r'(?m)^guid: (\w+)',file.read_text())[1]
    assert guid not in guids
    guids.add(guid)
output=[['资源 ID','目录','分类','参考屏','母稿 px','通道','处理','档位 U','美术 LTRB','Unity LBRT','枢轴 XY','文字安全 LTRB','状态','来源','原始文件 px','SHA256']]
def join(values):return '/'.join(map(str,values or []))
for r in rows:
    file=assets/r['category']/r['file']
    assert hashlib.sha256(file.read_bytes()).hexdigest()==r['sha256']
    if r['mode']=='RGBA' and r['id']!='scene.bridge': assert r['edge']==0,r['id']
    if r['category']=='Icons' and r['family']!='face' and not r['source'].startswith('assets/skills'):
        with Image.open(file) as im:
            x,y,right,bottom=im.getchannel('A').getbbox()
            assert min(x,y,im.width-right,im.height-bottom)>=im.width*.05, r['id']
    meta=Path(str(file)+'.meta').read_text()
    for key in ['spritePixelsToUnits: 100','enableMipMap: 0','textureType: 8','sRGBTexture: 1','spriteMode: 1','spriteMeshType: 0','maxTextureSize: 4096']:
        assert key in meta,(key,file)
    border=[int(v) for v in re.search(r'spriteBorder: \{x: (\d+), y: (\d+), z: (\d+), w: (\d+)\}',meta).groups()]
    assert border==(r['unityBorder'] or [0]*4)
    e=report[r['id']]
    assert r['px']==[int(e['width']),int(e['height'])] and e['borderLBRT']==join(r['unityBorder'])
    if r['source']=='SVG':
        assert (base/'Vector'/r['category']/(r['id']+'.svg')).is_file()
        native='SVG'
    else:
        raw=r['source'].split('#')[0]
        path=(base if raw.startswith('Illustration/') else base.parents[1])/raw
        with Image.open(path) as im: native='×'.join(map(str,im.size))
    family=f[r['family']]
    sizes=' / '.join('%s %d×%d'%(t,family['slots'][t]['w'],family['slots'][t]['h']) for t in r['tiers'])
    output.append([r['id'],r['category'],r['family'],' '.join(r['refs']),'×'.join(map(str,r['px'])),r['mode'],r['method'],sizes,join(r['slicePx']),join(r['unityBorder']),join(r['pivot']),join(r['safeTextPx']),r['state'],r['source'],native,r['sha256']])
with (data/'index.csv').open('w',encoding='utf-8-sig',newline='') as stream:csv.writer(stream).writerows(output)
print(len(guids),'unique GUIDs;',sum(int(e['meshTests']) for e in report.values()),'mesh checks')
print('SVG',sum(r['source']=='SVG' for r in rows),'9-slice',sum(bool(r['slicePx']) for r in rows),'RGBA',sum(r['mode']=='RGBA' for r in rows))
print('references absent',sorted(checks['refs']-{t for r in rows for t in r['refs']}))
