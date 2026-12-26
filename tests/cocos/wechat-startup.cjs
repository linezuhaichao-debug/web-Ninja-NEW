'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { check } = require('./player.cjs');
const build = path.resolve(process.argv[2] || 'cocos/build');
const web = path.join(build,'web-mobile');
const game = path.join(build,'wechatgame');
const names = ['home','shrine'];
const configs = Object.fromEntries(names.map(name => {
  const key = 'subpackages/'+name+'/config.json';
  return [key,fs.readFileSync(path.join(game,key),'utf8')];
}));

/**
 * @param options 真实微信配置和回调故障类型。@returns 无。
 * 只模拟微信的分包通知与本地配置读取，入口脚本、纹理及字体由微信包提供。
 */
function mock({configs,mode}) {
  const ready = new Set();
  window.trace = [];
  window.wx = {
    getFileSystemManager: () => ({
      readFileSync(file) {
        if (!ready.has(file)) throw Error('分包未就绪 '+file);
        return configs[file];
      },
    }),
    loadSubpackage({ name, success, fail }) {
      window.trace.push(name);
      if (window.trace.length===1 && mode==='lost') {
        window.stale = {success,fail};
        return;
      }
      const script = document.createElement('script');
      script.src = '/subpackages/'+name+'/game.js';
      script.onload = () => {
        ready.add('subpackages/'+name+'/config.json');
        if (mode!=='warm') success();
      };
      script.onerror = () => fail({errMsg:'分包脚本不存在 '+name});
      document.head.appendChild(script);
    },
  };
}

/**
 * @param browser 无头浏览器。@param mode 成功、配置就绪但不通知、首次完全无响应。
 * @returns 无。让真实 Creator 下载队列经历故障，验证按钮重试及失效回调。
 */
async function run(browser,mode) {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors = [], loaded = new Set();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
    const line=m.text();
    if (line.includes('[启动分包]')) console.log(mode,line.slice(0,180));
    if (m.type()==='error' && !(mode==='lost' && line.includes('home timeout'))) errors.push(line.slice(0,180));
  });
  await page.route('**/*',route=>{
    const url = new URL(route.request().url());
    const root = url.pathname.startsWith('/subpackages/') ? game : web;
    const file = path.resolve(root,'.'+url.pathname);
    // 拒绝 Web 同名回退，保证进首页确实依赖两个微信分包。
    if (url.hostname!=='localhost' || !file.startsWith(root+path.sep) ||
        /^\/assets\/(home|shrine)\//.test(url.pathname) || !fs.existsSync(file)) return route.abort();
    loaded.add(url.pathname);
    return route.fulfill({path:file});
  });
  try {
    await page.addInitScript(mock,{configs,mode});
    await page.goto('http://localhost/index.html');
    await page.evaluate(async()=>{
      const cc=await window.System.import('cc');
      window.active=key=>!!cc.find('Canvas/'+key)?.activeInHierarchy;
      // 手机安全区与逻辑画布留白会影响按钮位置，读取实际节点中心再派发触摸。
      window.retryPoint=()=>{
        const size=cc.view.getVisibleSize();
        const button=cc.find('Canvas/Opening/Retry').getComponent(cc.UITransform);
        const p=button.convertToWorldSpaceAR(new cc.Vec3());
        return [innerWidth*p.x/size.width,innerHeight*(1-p.y/size.height)];
      };
    });
    if (mode==='lost') {
      await page.waitForFunction(()=>window.active('Opening/Retry'));
      assert.deepEqual(await page.evaluate(()=>window.trace),['home']);
      const [x,y]=await page.evaluate(()=>window.retryPoint());
      assert(x>0 && x<390 && y>0 && y<844);
      await page.touchscreen.tap(x,y);
    }
    await page.waitForFunction(()=>window.active('Game/Cabinet/Lever'));
    if (mode==='lost') await page.evaluate(()=>{
      window.stale.fail({errMsg:'迟到的失败'});
      window.stale.success();
    });
    await page.waitForTimeout(150);
    const result = await page.evaluate(()=>({
      trace:window.trace,ready:window.active('Game/Cabinet/Lever'),opening:window.active('Opening'),
    }));
    assert.deepEqual(result,{trace:mode==='lost'?['home','home','shrine']:names,ready:true,opening:false});
    for (const name of names) assert([...loaded].some(p=>p.startsWith('/subpackages/'+name+'/native/')),name);
    assert.deepEqual(errors,[]);
    console.log(mode,result.trace.join(' → '),'首页可操作');
  } catch (error) {
    console.error(mode,errors.slice(0,4),await page.evaluate(()=>window.trace));
    throw error;
  } finally {
    await page.close();
  }
}

check(async browser=>{
  for (const mode of ['normal','warm','lost']) await run(browser,mode);
}).catch(e=>{console.error(e);process.exitCode=1;});
