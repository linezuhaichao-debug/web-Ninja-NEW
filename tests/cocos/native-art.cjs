'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname,'../..');
const sharp = require(path.join(root,'cocos/local/packer/node_modules/sharp'));
const source = path.join(root,'cocos/assets/bundles/scenery');
const build = path.resolve(process.argv[2] || path.join(root,'cocos/build'));
const json = file => JSON.parse(fs.readFileSync(file));
const originals = {
  bridge:['ui/v10.bridgefield.webp',945,1676],
  sakura:['sakura-dance.webp',1254,1254],
  banner:['ui/art.strip.webp',1284,442],
};

/** @param platform 当前输出的分包目录。@returns 无。检查原图字节、尺寸、引擎格式号和单份存储。 */
async function verify(platform) {
  const folder=path.join(build,platform,'scenery');
  let saved=0;
  for(const name of [...Object.keys(originals),'panels0','ember']) {
    const png=path.join(source,name+'.png');
    const {uuid}=json(png+'.meta');
    const id=path.join(uuid.slice(0,2),uuid);
    const data=json(path.join(folder,'import',id+'.json'));
    assert.deepEqual(data[3],['cc.ImageAsset']);
    const useWebp=platform==='web-mobile/assets' && !!originals[name] && process.env.COCOS_PNG_ONLY!=='1';
    assert.equal(data[5][0].fmt,useWebp?'4':'0',name);
    const file=path.join(folder,'native',id);
    assert(!fs.existsSync(file+(useWebp?'.png':'.webp')),name+' 重复编码');
    const actual=fs.readFileSync(file+(useWebp?'.webp':'.png'));
    const expected=useWebp?path.join(root,'assets',originals[name][0]):png;
    assert(actual.equals(fs.readFileSync(expected)),name+' 未使用原始文件');
    const {width,height}=await sharp(actual).metadata();
    if(originals[name]) assert.deepEqual([width,height],originals[name].slice(1),name);
    saved+=fs.statSync(png).size-actual.length;
  }
  console.log(platform,'战场图片尺寸、原始字节与格式通过，节省',saved,'字节');
}

/** @returns 无。验证短屏边界、高清密度和各切片之间的透明间隔。 */
async function controls() {
  const {cells,count,compact,bounds}=json(path.join(source,'panels.json'));
  assert.equal(count,1);
  const {width,height,hasAlpha}=await sharp(path.join(source,'panels0.png')).metadata();
  assert(hasAlpha && width<=2048 && height<=2048);
  const rects=[];
  for(const [id,[page,x,y,w,h]] of Object.entries(cells)) {
    assert(page===0 && x>=3 && y>=3 && w>0 && h>0 && x+w<=width-3 && y+h<=height-3,id);
    for(const [a,b,c,d] of rects) assert(x+w+6<=a || a+c+6<=x || y+h+6<=b || b+d+6<=y,id+' 串格');
    rects.push([x,y,w,h]);
  }
  for(const key of ['basicBrush','specialBrush','moveRim']) {
    for(const [prefix,boxes] of [['battleSmall.',compact],['battleWide.',bounds]]) {
      const [,,,w,h]=cells[prefix+key];
      assert(w>=boxes[key][2]*1.88 && h>=boxes[key][3]*1.88,key+' 缺高清图');
    }
  }
  assert.deepEqual(cells['short.rulesList'].slice(3),[304,1105]);
  assert.deepEqual(cells['short.paused'].slice(3),[354,589]);
  console.log(rects.length,'个战斗切片边界和双倍密度通过');
}
Promise.all([controls(),verify('web-mobile/assets'),verify('wechatgame/subpackages')])
  .catch(e=>{console.error(e);process.exitCode=1;});
