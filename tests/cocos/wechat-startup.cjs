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
 * @returns 保留 Web 辅助函数的启动模块。只复制本次微信产物的入口注册段，旧包无标记时原样返回。
 * 注册段必须位于匿名模块的 execute 内，直接拼在文件末尾会抢占 System.getRegister() 的返回值。
 */
function startupScript() {
  const file = 'src/chunks/bundle.js';
  const source = fs.readFileSync(path.join(web,file),'utf8');
  const wx = fs.readFileSync(path.join(game,file),'utf8');
  const begin = '/* Ninja:bundle-entries:start */';
  const end = '/* Ninja:bundle-entries:end */';
  const i = wx.indexOf(begin), j = wx.indexOf(end);
  if (i<0 && j<0) return source;
  assert(i>=0 && j>i && i===wx.lastIndexOf(begin) && j===wx.lastIndexOf(end),'微信分包入口标记不完整或重复');
  const close = '\n} }; });';
  assert(source.startsWith('System.register([], function(_export, _context) { return { execute: function () {')
    && source.trimEnd().endsWith(close),'Web 启动模块结构已变更');
  const offset = source.lastIndexOf(close);
  return source.slice(0,offset)+'\n'+wx.slice(i,j+end.length)+source.slice(offset);
}
const startup = startupScript();

/**
 * @param options 真实微信配置和回调故障类型。@returns 无。
 * 只模拟微信的分包通知与本地配置读取，入口脚本、纹理及字体由微信包提供。
 */
function mock({configs,mode}) {
  const ready = new Set();
  let delayed;
  window.trace = [];
  window.configReads = [];
  window.wx = {
    getFileSystemManager: () => ({
      readFileSync(file) {
        if (!ready.has(file)) throw Error('分包未就绪 '+file);
        window.configReads.push(file);
        // 让第一次探测只能读配置，等它返回以后平台才执行入口并发出成功回调。
        if (delayed) {
          setTimeout(delayed, 50);
          delayed = undefined;
        }
        return configs[file];
      },
    }),
    loadSubpackage({ name, success, fail }) {
      window.trace.push(name);
      // Ctrl+R 后配置已可读，但平台不再执行分包 game.js，也未派发成功或失败回调。
      if (mode==='recompile') {
        ready.add('subpackages/'+name+'/config.json');
        return;
      }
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
      if (mode==='late' && name==='home') {
        ready.add('subpackages/home/config.json');
        delayed = () => document.head.appendChild(script);
      } else document.head.appendChild(script);
    },
  };
}

/**
 * @param browser 无头浏览器。@param mode 成功、入口无通知、重编译只读配置、入口迟到、首次完全无响应。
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
    // late 单独验证缺少预注册的导出物，探测时不能触发不可恢复的虚拟模块导入。
    if (url.pathname==='/src/chunks/bundle.js' && mode!=='late') {
      return route.fulfill({contentType:'application/javascript',body:startup});
    }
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
    assert(loaded.has('/src/chunks/bundle.js'),'未加载启动模块');
    const reads = Object.keys(configs);
    if (mode==='late') reads.unshift(reads[0]);
    assert.deepEqual(await page.evaluate(()=>window.configReads),reads);
    for (const name of names) {
      const base = '/subpackages/'+name+'/';
      assert.equal(loaded.has(base+'game.js'),mode!=='recompile',name+' 分包入口执行路径不符');
      assert([...loaded].some(p=>p.startsWith(base+'native/')),name);
    }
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
  for (const mode of ['normal','warm','recompile','late','lost']) await run(browser,mode);
}).catch(e=>{console.error(e);process.exitCode=1;});
