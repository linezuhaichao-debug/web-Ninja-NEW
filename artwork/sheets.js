'use strict';
/**
 * 逐个读取原本就分离的透明件，仅测量矩形留白。
 * @param {HTMLImageElement} image 单件矢量稿、双件横排、四格表情、手型或九格 RGBA 原稿
 * @param {string} name 文件名，报错时定位到原件。法术允许不相连的火星和飞沫
 * @param {boolean} single 独立整张 PNG 使用单格，与矢量件共用边界检查
 * @returns {HTMLCanvasElement[]} 从左至右、从上至下的完整部件，保留边缘抗锯齿
 */
function sheetPieces(image, name, single = false) {
  const { width: w, height: h } = image;
  const make = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const context = make(w, h).getContext('2d');
  context.drawImage(image, 0, 0);
  const rgba = context.getImageData(0, 0, w, h).data;
  const effects = name.endsWith('-fx');
  const visited = new Uint8Array(w * h),
    queue = new Uint32Array(w * h);
  const pair = name === '10-flask';
  const quad = /-(face|hands|flight|paws|arms|legs|wrist|silk|zori|mantle|quake-fx)$/.test(name);
  const columns = single || name.endsWith('.svg') ? 1 : pair || quad ? 2 : 3;
  const rows = pair ? 1 : columns;
  const items = Array.from({ length: columns * rows }, () => []);
  // 主色块用半透明阈值识别，忽略孤立的压缩杂点。连通块只参与测量，不参与作画。
  for (let i = 0; i < w * h; i++) {
    if (visited[i] || rgba[i * 4 + 3] < 110) continue;
    let end = 1,
      left = w,
      right = 0,
      top = h,
      bottom = 0;
    queue[0] = i;
    visited[i] = 1;
    for (let j = 0; j < end; j++) {
      const p = queue[j],
        x = p % w,
        y = Math.floor(p / w);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
      for (const d of [-1, 1, -w, w]) {
        const k = p + d;
        if (k >= 0 && k < w * h && Math.abs((k % w) - x) <= 1 && !visited[k] && rgba[k * 4 + 3] >= 110) {
          visited[k] = 1;
          queue[end++] = k;
        }
      }
    }
    if (end < (effects ? 27 : 320)) continue;
    const cell =
      Math.floor(((left + right) * columns) / (2 * w)) +
      columns * Math.floor(((top + bottom) * rows) / (2 * h));
    items[cell].push({ left, right, top, bottom, area: end });
  }
  const bounds = items.map((parts, i) => {
    if (!parts.length || (!effects && parts.length !== 1))
      throw Error(name + ' 格 ' + (i + 1) + ' 件数异常 ' + JSON.stringify(parts));
    const edge = (key, fn) => fn(...parts.map((p) => p[key]));
    const left = edge('left', Math.min),
      top = edge('top', Math.min),
      right = edge('right', Math.max),
      bottom = edge('bottom', Math.max);
    if (!left || !top || right === w - 1 || bottom === h - 1)
      throw Error(name + ' 格 ' + (i + 1) + ' 原件触边');
    return { left, top, right, bottom };
  });
  return bounds.map(({ left, top, right, bottom }, i) => {
    const pad = 2;
    for (const [j, b] of bounds.entries()) {
      if (
        j !== i &&
        left - pad <= b.right &&
        top - pad <= b.bottom &&
        right + pad >= b.left &&
        bottom + pad >= b.top
      )
        throw Error(name + ' 格 ' + (i + 1) + ' 与 ' + (j + 1) + ' 外框重叠 ' + JSON.stringify(bounds));
    }
    const width = right - left + 1 + 2 * pad,
      height = bottom - top + 1 + 2 * pad;
    const piece = make(width, height);
    piece.getContext('2d').drawImage(image, left - pad, top - pad, width, height, 0, 0, width, height);
    return piece;
  });
}
