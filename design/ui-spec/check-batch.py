"""只读预检。默认验证样例登记，--files DIRECTORY 额外读取实际 PNG（需要 Pillow）。"""
from pathlib import Path
import json, argparse, re
base=Path(__file__).resolve().parent
def read(file):
    return json.loads(Path(file).read_text(encoding='utf-8-sig'))
def require(condition,detail):
    if not condition: raise ValueError(detail)
spec=read(base/'tokens.json')
families={f['id']:f for f in spec['families']}
refs={p['id'] for p in read(base/'measurements.json')['screens']}
def check(batch,folder):
    ids=set()
    require(isinstance(batch,list) and batch,'批次为空')
    for r in batch:
        key=r['id']
        require(re.fullmatch(r'[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*',key) and key not in ids,key+' ID 无效或重复')
        ids.add(key)
        f=families[r['family']]
        require(f['method'] not in ('layout','layers'),key+' 组合与布局项应登记独立部件')
        require(r['file']==key+'.png',key+' 文件名不匹配')
        require(r['px']==f['master'],key+' 必须使用最大母稿 '+str(f['master']))
        require(r['tiers'] and len(r['tiers'])==len(set(r['tiers']))<=3 and set(r['tiers'])<=set(f['slots']),key+' 未登记档位')
        require(r['refs'] and set(r['refs'])<=refs,key+' 参照画面无效')
        require(len(r['pivot'])==2 and all(0<=v<=1 for v in r['pivot']),key+' 锚点越界')
        if f['id']=='charm':require(r['pivot']==[.5,1],key+' 吊牌应为上中锚点')
        expected=[c*spec['masterScale'] for c in f['cut']] if f['cut'] else None
        require(expected==r['slicePx'],key+' 切线不匹配 '+str(expected))
        require(r.get('unityBorder')==f.get('unityBorder'),key+' Unity Border 顺序或值有误')
        require(r['state'] in ['normal','selected','disabled','pressed','busy','focus'],key+' 未知状态')
        require(r['textLayer'] in ('none','runtime') or (f['id']=='scene.logo' and r['textLayer']=='art'),key+' 不能烘字')
        if r['textLayer']=='runtime':
            edge=r['safeTextPx']
            require(edge and len(edge)==4 and min(edge)>=0,key+' 缺少文字安全边距')
            for tier in r['tiers']:
                z=f['slots'][tier]
                require(min(z['w']-edge[0]-edge[2],z['h']-edge[1]-edge[3])>=(z.get('font') or 36),key+' 文字安全区过小')
        require(r['mode']==('RGB' if f['method']=='cover' else 'RGBA'),key+' 独立图层通道不匹配')
        if folder:
            from PIL import Image
            file=folder/r['file']
            require(file.read_bytes()[24]==8,key+' PNG 必须为每通道 8 位')
            with Image.open(file) as im:
                require(im.format=='PNG' and im.mode==r['mode'] and list(im.size)==r['px'],key+' 图像与登记不符')
                if im.mode=='RGBA':
                    lo,hi=im.getchannel('A').getextrema()
                    require(lo==0 and hi>0,key+' 缺少透明像素或图像全空')
    print('通过',len(ids),'项', '含 PNG 文件' if folder else '仅登记数据')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('batch',nargs='?',type=Path,default=base/'batch.example.json')
    parser.add_argument('--files',type=Path)
    args=parser.parse_args()
    check(read(args.batch),args.files)
