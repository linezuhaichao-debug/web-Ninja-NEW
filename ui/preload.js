'use strict';

// 保留图片引用，让之后创建的 CSS 背景、img、SVG 和画布复用同一批资源。
// 不强制同时解码所有大图，避免手机常驻数百 MB 的像素数据。
const gameImages = new Map();

function collectGameImages() {
  // 复用战斗脚本已经创建的对象，失败重试时也要更新画布实际使用的图片。
  for (const image of [
    battleAtlas, spiritAtlas, clanRealms, lotusMoon, lotusInk.image, lotusEdge.image,
    emberRain.image, sakuraDance, inariFire.image, inariShow.gate, contractArt.image,
    contractRealms.image, ...Object.values(forbiddenArt.signs),
  ]) gameImages.set(image.src, image);

  const styles = getComputedStyle(document.documentElement);
  const sheets = ['--portraits', '--badges', '--regions', '--grove', '--workbench']
    .map(key => styles.getPropertyValue(key).match(/url\(["']?([^"')]+)/)?.[1])
    .filter(Boolean);
  for (const src of [...uiAssetIds.map(uiSource), ...Object.values(portraitSheets), ...sheets]) {
    const url = new URL(src, document.baseURI).href;
    if (!gameImages.has(url)) gameImages.set(url, new Image());
  }
}

function loadGameImage([url, image]) {
  if (image.naturalWidth && image.complete) return Promise.resolve(true);
  return new Promise(resolve => {
    function finish() {
      image.removeEventListener('load', finish);
      image.removeEventListener('error', finish);
      resolve(image.naturalWidth > 0);
    }
    image.addEventListener('load', finish);
    image.addEventListener('error', finish);
    if (!image.src || image.complete) image.src = url;
  });
}

async function preloadGame() {
  const opening = $('#opening');
  const track = opening.querySelector('.loadTrack');
  const label = opening.querySelector('small');
  const actions = opening.querySelector('.loadActions');
  const controls = document.querySelectorAll('#app > main, #app > header, #app > nav');
  for (const el of controls) el.inert = true;
  // Pages 在资源包下载完毕后才执行游戏脚本，此时 load 可能已经触发。
  const pageReady = document.readyState === 'complete' ? Promise.resolve()
    : new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
  const fonts = Promise.allSettled(Array.from(document.fonts, font => font.load()));
  collectGameImages();
  let loaded = 0;
  const start = Number(track.getAttribute('aria-valuenow'));
  function progress() {
    const percent = start + Math.floor((100 - start) * loaded / (gameImages.size + 1));
    track.style.setProperty('--loaded', percent + '%');
    track.setAttribute('aria-valuenow', percent);
    label.textContent = '正在载入 ' + percent + '%';
  }
  progress();
  async function loadBatch(pending) {
    const failed = [];
    let next = 0;
    async function worker() {
      while (next < pending.length) {
        const entry = pending[next++];
        if (await loadGameImage(entry)) {
          loaded++;
          progress();
        } else failed.push(entry);
      }
    }
    await Promise.all(Array.from({ length: Math.min(16, pending.length) }, worker));
    return failed;
  }

  let [failed] = await Promise.all([loadBatch(Array.from(gameImages)), pageReady, fonts]);
  loaded++;
  if (failed.length) failed = await loadBatch(failed);
  while (failed.length) {
    track.hidden = true;
    label.textContent = failed.length + ' 张图片加载失败';
    actions.hidden = false;
    const retry = await new Promise(resolve => {
      actions.firstElementChild.onclick = () => resolve(true);
      actions.lastElementChild.onclick = () => resolve(false);
    });
    if (!retry) break;
    actions.hidden = true;
    track.hidden = false;
    progress();
    failed = await loadBatch(failed);
  }
  // 首页在预加载前已渲染。若首次请求失败，重试成功后让原有 img 也重新取图。
  for (const image of document.images) {
    if (!image.naturalWidth && gameImages.get(image.src)?.naturalWidth) image.src = image.src;
  }
  for (const el of controls) el.inert = false;
  opening.remove();
}
