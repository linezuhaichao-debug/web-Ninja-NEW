'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { block } = require('../../tools/cocos/pack-spine.cjs');

const root = path.resolve(__dirname,'../..');
const project = path.join(root,'cocos');
const build = path.resolve(process.argv[2] || path.join(project,'build'));
const creator = process.env.COCOS_CREATOR || 'C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe';
const tsc = path.join(path.dirname(creator),'resources/resources/3d/engine/node_modules/typescript/lib/tsc.js');
const out = path.join(project,'local/spine-test');
execFileSync(process.execPath,[tsc,'--target','es2019','--module','commonjs','--strict','--skipLibCheck',
  '--outDir',out,path.join(project,'assets/scripts/arena/SpineBlock.ts')],{stdio:'inherit',windowsHide:true});
const { unpackSpine } = require(path.join(out,'SpineBlock.js'));

/** @param bundles 当前平台的分包目录。@returns 无。逐个核对完整 JSON，Creator 会重排对象属性，数组顺序、关键帧数值和事件必须完全一致。 */
function check(bundles) {
  let count = 0, clips = 0;
  for (const group of ['arena','gallery']) {
    const src = path.join(project,'assets/bundles',group);
    const dir = path.join(build,bundles,group,'import');
    for (const name of fs.readdirSync(src).filter(f=>f.endsWith('.json'))) {
      const file = path.join(src,name);
      const { uuid } = JSON.parse(fs.readFileSync(file+'.meta'));
      const data = JSON.parse(fs.readFileSync(path.join(dir,uuid.slice(0,2),uuid+'.json')));
      const type = data[3][0], row = data[5][0];
      assert.equal(type[0],'sp.SkeletonData');
      assert.equal(row[1]+'.json',name);
      const payload = row[type[1].indexOf('_skeletonJson')+1];
      assert(payload.ninjaLz4, name+' 未压缩');
      const unpacked = unpackSpine(payload);
      const original = JSON.parse(fs.readFileSync(file));
      assert.deepEqual(unpacked,original,name+' 解码与工程不符');
      assert.equal(unpackSpine(unpacked),unpacked,'不能重复解码');
      clips += Object.keys(unpacked.animations).length;
      count++;
    }
  }
  assert.equal(count,37);
  assert.equal(clips,129);
  console.log(bundles,count,'份骨架，',clips,'段动画全部还原');
}

const sample = { name:'雪樱🌸',events:['a'.repeat(600),'xyz'.repeat(1800)],time:1/60 };
const packed = block(sample);
assert.deepEqual(unpackSpine(packed),sample);
assert.throws(()=>unpackSpine({...packed,size:packed.size-1}));
assert.throws(()=>unpackSpine({...packed,ninjaLz4:packed.ninjaLz4.slice(0,-8)}));
assert.throws(()=>unpackSpine({ninjaLz4:'AAAA',size:2}));
assert.throws(()=>unpackSpine({...packed,size:4194305}));
check('web-mobile/assets');
check('wechatgame/subpackages');
