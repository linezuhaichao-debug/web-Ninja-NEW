"""从设计稿和规格源构建独立手册，只写本目录。Python 3.10+，依赖 markdown-it-py。"""
import csv, json, re, base64, struct, html, hashlib
from pathlib import Path
from markdown_it import MarkdownIt
D=Path(__file__).resolve().parent
root=D.parents[1]
art=root/'design/ui-review/05-moonrise'
def read(name): return (D/name).read_text(encoding='utf-8-sig')
def load(name): return json.loads(read(name))
def enc(file): return base64.b64encode(file.read_bytes()).decode('ascii')
def png(file):
    head=file.open('rb').read(26)
    assert head[:8]==b'\x89PNG\r\n\x1a\n',file
    return (*struct.unpack('>II',head[16:24]),{2:'RGB',6:'RGBA'}[head[25]])
def csvout(name,headers,rows):
    with (D/name).open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(headers)
        writer.writerows(rows)
def dims(a):return '×'.join(str(v) for v in a)
def table(keys,rows):
    return '\n'.join(['| '+' | '.join(str(i) for i in r)+' |' for r in [keys,['---']*len(keys),*rows]])
def short(s):return re.sub(r' +',' ',s)
data=load('measurements.json')
s=load('tokens.json')
source=load('sources.json')
colors=dict(re.findall(r"(\w+): '(#[0-9A-Fa-f]{6})'",(root/'art.js').read_text(encoding='utf8').split('const castColors')[0]))
assert len(colors)==12
spec={};lookup={};families={};lists={'button':[],'icon':[],'surface':[]}
units=s['masterScale']
for family in s['families']:
    fid,kind,slots,cut=map(family.get,('id','kind','slots','cut'))
    assert fid not in families and 1<=len(slots)<=3
    assert set(slots)<=set('SML') and all(x>0 for x in family['master'])
    assert family['method']=='cover' or family['master']==[max(v[a] for v in slots.values())*units for a in ('w','h')],fid
    assert bool(cut)==(family['method']=='nine')
    if cut:
        l,t,right,bottom=cut
        assert family['unityBorder']==[l,bottom,right,t],fid
    families[fid]=family
    detail=[]
    for k,z in slots.items():
        w,h=z['w'],z['h']
        assert not z.get('font') or z['font']>=36
        if cut: assert w-cut[0]-cut[2]>=24 and h-cut[1]-cut[3]>=12,fid
        target=dims([w,h])
        lookup[fid+'.'+k]=target
        if kind not in ('button','icon'):lookup[fid]=target
        detail.append(k+' '+target+(' / '+str(z['font']) if z.get('font') else ''))
    names={'fixed':'等比','nine':'九切','alpha':'透明','mask':'裁切','layers':'分层','layout':'布局','cover':'居中铺满'}
    mode=names[family['method']]
    if cut: mode+=' '+'/'.join(map(str,cut))
    sizes='、'.join(detail)
    master=dims(family['master']) if family['method']!='layout' else '仅布局'
    lists['surface' if kind=='art' else kind].append([fid+' · '+family['name'],sizes,master,mode,family['note']])
    spec[fid]=[family['name'],kind,sizes,master,mode,'/'.join(str(c) for c in family['unityBorder']) if cut else '',family['note']]
for key,(size,line,role) in s['fonts'].items():
    assert size>=(36 if key=='tag' else 42) and line>=size
    lookup['text.'+key]=str(size)+' / '+str(line)+' 字号与行高'
assert s['minTouch']>=144
boards={};pages={};images={};digests={}
for page in data['screens']:
    ref=page['id'];src=art/page['file']
    assert ref not in pages and page['column']<page['count']
    pages[ref]=page
    if src.name not in boards:
        w,h,_=png(src)
        assert w%page['count']==0 and h==2*w/page['count']
        boards[src.name]=[w,h]
        digests[src.name]=hashlib.sha256(src.read_bytes()).hexdigest()
        images[src.name]='data:image/png;base64,'+enc(src)
    page['width']=boards[src.name][0]//page['count']
assert len(boards)==17 and len(pages)==48 and set(pages)=={r['ref'] for r in data['samples']}
assert sorted(p['page'] for p in pages.values())==list(range(1,49))
ruler=data['ruler']
rows=[]
seen=set()
for i,r in enumerate(data['samples']):
    p=pages[r['ref']]
    x,y,w,h=r['box'];key=r['to']
    assert 0<=x<x+w<=ruler[0] and 0<=y<y+h<=ruler[1] and key in lookup,(r,key)
    assert (r['ref'],r['obj']) not in seen
    seen.add((r['ref'],r['obj']))
    def scale(width):return [int(t*width/ruler[0]+.5) for t in [x,y,w,h]]
    raw=scale(p['width']);raw[0]+=p['column']*p['width']
    r.update(raw=raw,design=dims(scale(1080)[2:]),native=dims(raw[2:]),target=lookup[key])
    rows.append([p['page'],p['file'],r['ref'],p['name'],r['obj'],*raw,r['design'],key,r['target']])
csvout('measurements.csv',['页码','来源','屏','界面','对象','原图X约','原图Y约','原图宽约','原图高约','1080参考宽约','建议档位','建议框或字号行高'],rows)
csvout('families.csv',['ID','组件','分类','Unity参考尺寸与字号','最大母稿px','切法与美术LTRB','Unity Border LBRT','用法'],[[k,*v] for k,v in spec.items()])
csvout('backgrounds.csv',['场景ID','画面','图层','禁止合并与复用规则'],source['backgrounds'])
for name,w,h,nx,ny,fmt,note in source['sheets']:
    assert png(root/'assets'/(name+'.png'))==(w,h,fmt),name
atlas=[[n+'.png',dims([w,h])+' '+fmt,(dims([a,b])+' 格，单格 '+dims([f'{w/a:g}',f'{h/b:g}'])) if a else '按原区域',info] for n,w,h,a,b,fmt,info in source['sheets']]
csvout('atlas.csv',['传统图集','规格','格子','槽位与用途'],atlas)
with (D/'runtime.csv').open(encoding='utf-8-sig') as f:
    runtime=list(csv.reader(f))[1:]
rt={}
for width,height,screen,part,sel,w,h,font,bw,bh in runtime:
    assert not bw or min(int(bw),int(bh))>=44,(screen,part)
    rt.setdefault((screen,part,sel),[]).append([dims([w,h]),dims([bw,bh]) if bw else '—',font if part in ('余额','导航字','技能说明','倍率','页签','确认','开战') else '—'])
assert all(len(v)==2 for v in rt.values())
head=['资源族','布局框 / 字号','母稿 px','切法 / LTRB','使用规则']
cases=load('phones.json')
devices=[]
for d in cases:
    w,h=d['screen'];left,top,right,bottom=d['insets']
    safe=round((h-top-bottom)*1080/w)
    long=safe>=2100
    fixed=[180,648,336,264,72] if long else [168,576,312,240,48]
    header,board,controls,nav,gaps=fixed
    hero=safe-sum(fixed)
    assert hero>=300 and board%3==0
    d.update(safe=safe,zones=[header,hero,board,controls,nav,gaps],deck=780 if long else 648)
    devices.append([d['name'],dims(d['screen']),str(top)+' / '+str(bottom),safe,hero,board,d['deck']])
dh=['样本','屏幕 px','模拟顶 / 底 px','安全高','召集插画区','盘面高','战斗底台高']
csvout('phones.csv',dh,devices)
parts={
 'devices':table(dh,devices),
 'buttons':table(head,lists['button']),
 'icons':table(head,lists['icon']),
 'surfaces':table(head,lists['surface']),
 'fonts':table(['角色','字号 / 行高','适用'],[[k,str(z[0])+' / '+str(z[1]),z[2]] for k,z in s['fonts'].items()]),
 'backgrounds':table(['场景','来源','分层','复用与安全区'],source['backgrounds']),
 'sheets':table(['原图集','像素 / 通道','列 × 行','槽位与用途'],atlas),
 'runtime':table(['对象','360 图面','360 按钮','390 图面','390 按钮','字级 360 / 390'],[[sc+'·'+part,*a[:2],*b[:2],a[2]+' / '+b[2] if a[2]!='—' else '—'] for (sc,part,sel),(a,b) in rt.items()]),
 'palette':table(['色名','sRGB'],list(colors.items())),
 'inspect':'在同目录的《UI生产规范.html》按画面和组件核对原图框。数值另见 measurements.csv。共 '+str(len(rows))+' 处样本。',
 'batches':table(['批次','范围','交付','参照','验收'],source['batches'])}
guide=read('guide.md')
assert set(re.findall(r'{{(\w+)}}',guide))==set(parts)
out=guide
for k,v in parts.items():out=out.replace('{{'+k+'}}',v)
(D/'README.md').write_text('# 忍战 · 月下召集　手机 UI 美术资源生产规范 · Unity\n\n'+s['version']+'　尺寸评审稿。由 build.py 生成。数值以 tokens.json 为准，图集兼容规则以项目美术手册为准。\n\n'+out,encoding='utf8')
md=MarkdownIt('commonmark',{'html':True}).enable('table')
parts['inspect']='<div id="viewer"></div>'
parts['palette']='<div class="swatches">'+''.join('<div><b style="background:'+val+'"></b>'+key+' <code>'+val+'</code></div>' for key,val in colors.items())+'</div>'
for k,v in parts.items():guide=guide.replace('{{'+k+'}}',v)
body=md.render(guide)
body=re.sub(r'<h2>(\d\d)　',r'<h2 id="ch\1"><i>\1</i>',body)
body=body.replace('<table>','<div class="scroll" tabindex="0"><table>').replace('</table>','</table></div>')
payload={'cases':cases,'pages':pages,'samples':data['samples'],'families':families,'font':s['fonts'],'images':images}
result=read('handbook.template').replace('@@BODY@@',body).replace('@@COUNT@@',str(len(rows))).replace('@@BRUSH@@',enc(root/'assets/brush.woff2')).replace('@@DATA@@',json.dumps(payload,ensure_ascii=False,separators=(',',':')))
(D/'UI生产规范.html').write_text(result,encoding='utf8')
(D/'review-sources.json').write_text(json.dumps(digests,ensure_ascii=False,indent=2),encoding='utf8')
print(len(rows),'samples',len(families),'families',len(runtime),'runtime rows',len(pages),'screens')
