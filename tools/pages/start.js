'use strict';

async function startPages(manifest) {
  const label = document.querySelector('#opening small');
  const track = document.querySelector('.loadTrack');
  const actions = document.querySelector('.loadActions');
  const total = manifest.reduce((sum, item) => sum + item.size, 0);
  const cacheName = 'ninja-wars:' + new URL('.', document.baseURI).pathname;
  let cache, game, loaded = 0;
  try {
    cache = await caches.open(cacheName);
  } catch {
    // 隐私模式或非安全上下文可能禁用 Cache Storage，仍可直接联网加载。
  }
  window.moonriseImages = {};
  window.gameSheets = {};

  function progress() {
    // 下载与本地读取占前 95%，余下交给游戏检查图片和字体。
    const percent = Math.floor(95 * loaded / total);
    track.style.setProperty('--loaded', percent + '%');
    track.setAttribute('aria-valuenow', percent);
    label.textContent = '正在载入 ' + percent + '%';
  }

  async function valid(item, bytes) {
    if (bytes.byteLength !== item.size) return false;
    if (!crypto.subtle) return true;
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('') === item.digest;
  }

  async function read(item) {
    if (cache) {
      try {
        const hit = await cache.match(item.file);
        if (hit) {
          const bytes = await hit.arrayBuffer();
          if (await valid(item, bytes)) return bytes;
          await cache.delete(item.file);
        }
      } catch {
        // 读取失败时只重新下载当前包。
      }
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(item.file, { cache: attempt ? 'reload' : 'default' });
        if (!response.ok) throw Error('HTTP ' + response.status);
        const bytes = await response.arrayBuffer();
        if (!await valid(item, bytes)) throw Error('资源包校验失败');
        if (cache) await cache.put(item.file, new Response(bytes)).catch(() => {});
        return bytes;
      } catch (error) {
        if (attempt === 2) throw error;
        await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }

  function install(item, bytes) {
    if (!item.pieces) {
      game = JSON.parse(new TextDecoder().decode(bytes));
      return;
    }
    // 切片共用原始二进制包，不生成大段 Base64。CSS、SVG 和画布共用同一 URL。
    const pack = new Blob([bytes]);
    let offset = 0;
    for (const [name, size] of item.pieces) {
      const url = URL.createObjectURL(pack.slice(offset, offset + size, 'image/webp'));
      offset += size;
      const atlas = name.startsWith('@');
      const id = atlas ? name.slice(1) : name;
      (atlas ? window.gameSheets : window.moonriseImages)[id] = url;
      const key = (atlas ? '--atlas-' : '--ui-') + id.replaceAll('.', '-');
      document.documentElement.style.setProperty(key, 'url(' + url + ')');
    }
  }

  let pending = manifest;
  progress();
  while (pending.length) {
    let next = 0;
    const failed = [];
    async function worker() {
      while (next < pending.length) {
        const item = pending[next++];
        try {
          install(item, await read(item));
          loaded += item.size;
          progress();
        } catch (error) {
          console.warn(item.file, error);
          failed.push(item);
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(6, pending.length) }, worker));
    pending = failed;
    if (failed.length) {
      track.hidden = true;
      label.textContent = failed.length + ' 个资源包加载失败';
      actions.lastElementChild.hidden = true;
      actions.hidden = false;
      await new Promise(resolve => { actions.firstElementChild.onclick = resolve; });
      actions.firstElementChild.onclick = null;
      actions.hidden = true;
      actions.lastElementChild.hidden = false;
      track.hidden = false;
      progress();
    }
  }

  // 只有新版本全部就绪才清理旧包，保留同一站点其他游戏的缓存。
  if (cache) {
    const current = new Set(manifest.map(item => new URL(item.file, document.baseURI).href));
    cache.keys().then(keys => Promise.all(keys.filter(key => !current.has(key.url)).map(key => cache.delete(key))))
      .catch(() => {});
  }
  const style = document.createElement('style');
  style.textContent = game.css;
  document.head.append(style);
  document.querySelector('#startup').remove();
  for (const code of game.scripts) {
    const script = document.createElement('script');
    script.textContent = code;
    document.body.append(script);
    script.remove();
  }
}
