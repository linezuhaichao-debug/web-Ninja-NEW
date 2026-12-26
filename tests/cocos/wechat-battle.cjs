'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { check } = require('./player.cjs');
const { play } = require('./journey.cjs');

// 只借用 Web Mobile 的引擎和输入环境。战斗配置、贴图、骨骼和动作全部从微信产物读取。
// 本测试覆盖开发者工具曾过滤 WebP 的故障，不模拟微信 JS API 或真机 GPU。
const root = path.resolve(process.argv[2] || 'cocos/build/wechatgame');
const game = JSON.parse(fs.readFileSync(path.join(root,'game.json')));
const groups = ['arena','scenery'];
const readJson = file => JSON.parse(fs.readFileSync(file,'utf8'));

/**
 * @param page 本轮首通页面。@param loaded 已交付给引擎的微信文件路径集合。
 * @returns 无。独占这两个资源包的请求，缺文件时禁止回退到 Web 副本。
 */
async function serveBattle(page, loaded) {
  for (const group of groups) {
    const pkg = game.subpackages.find(p => p.name === group);
    assert.equal(pkg?.root,'subpackages/'+group+'/');
    const folder = path.join(root,pkg.root);
    const prefix = 'http://localhost/assets/'+group+'/';
    await page.route(prefix+'**', async route => {
      const url = new URL(route.request().url());
      const relative = decodeURIComponent(url.pathname.slice(new URL(prefix).pathname.length));
      // Creator 在两个宿主使用不同的分包入口名，均为同一 System.register 模块。
      const name = relative === 'index.js' ? 'game.js' : relative;
      const file = path.resolve(folder,name);
      if (!file.startsWith(folder) || /\.webp$/i.test(name) || !fs.existsSync(file)) {
        console.error('微信战斗分包不可读',pkg.root+name);
        return route.fulfill({status:404,body:'file does not exist'});
      }
      await route.fulfill({path:file});
      loaded.add(pkg.root+name);
    });
  }
}

/** @param loaded 实际读取的文件。@returns 无。避免只进入主界面或误用 Web 图片也算通过。 */
function verify(loaded) {
  for (const group of groups) {
    const folder = 'subpackages/'+group+'/';
    assert(loaded.has(folder+'config.json'),group+' 配置未加载');
    assert([...loaded].some(name => name.startsWith(folder+'native/')),group+' 未加载原生资源');
  }
  for (const name of ['bridge','banner','sakura']) {
    const png = path.resolve('cocos/assets/bundles/scenery',name+'.png');
    const {uuid} = readJson(png+'.meta');
    const key = uuid.slice(0,2)+'/'+uuid;
    const rel = 'subpackages/scenery/native/'+key+'.png';
    assert(loaded.has(rel),name+' 没有从微信分包读取 PNG');
    assert(fs.readFileSync(path.join(root,rel)).equals(fs.readFileSync(png)),name+' 未使用工程原图');
  }
}

check(async browser => {
  for (const [width,height] of [[390,844],[360,640]]) {
    const loaded = new Set();
    await play(browser,width,height,page => serveBattle(page,loaded));
    verify(loaded);
    console.log(width,'微信战斗分包实际读取',loaded.size,'个文件，桥面、横幅和樱花原图通过');
  }
}).catch(e => { console.error(e); process.exitCode = 1; });
