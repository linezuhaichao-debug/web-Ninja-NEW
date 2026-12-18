'use strict';
/**
 * 轮廓可能跨格（雪樱衣袖、鹰翼），用八邻域分离连通的墨线而非按格硬裁。
 * @param {HTMLImageElement} image 透明原稿
 * @param {number[]} rows 逐行主体数，按中心点从上到下，再从左到右
 * @returns {HTMLCanvasElement[]} 按阅读顺序排列、去除邻件的透明零件
 */
function cutIslands(image, rows) {
  const { width, height } = image;
  const sheet = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = sheet.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const src = ctx.getImageData(0, 0, width, height).data;
  const labels = new Uint32Array(width * height);
  const queue = new Int32Array(labels.length);
  const islands = [];
  let label = 0;
  for (let seed = 0; seed < labels.length; seed++) {
    if (labels[seed] || src[seed * 4 + 3] < 40) continue;
    let count = 1,
      left = width,
      top = height,
      right = 0,
      bottom = 0;
    labels[seed] = ++label;
    queue[0] = seed;
    for (let j = 0; j < count; j++) {
      const k = queue[j],
        x = k % width,
        y = Math.floor(k / width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const n = k + dy * width + dx;
          if (x + dx < 0 || x + dx >= width || labels[n] || !(src[n * 4 + 3] >= 40)) continue;
          labels[n] = label;
          queue[count++] = n;
        }
    }
    if (count > 5000) islands.push({ label, left, top, right, bottom, count });
  }
  const size = rows.reduce((a, b) => a + b, 0);
  if (islands.length < size) throw Error('分件粘连，预期 ' + size + '，实际 ' + islands.length);
  const pieces = islands
    .sort((a, b) => b.count - a.count)
    .slice(0, size)
    .sort((a, b) => a.top + a.bottom - b.top - b.bottom);
  return rows
    .flatMap((n) => pieces.splice(0, n).sort((a, b) => a.left - b.left))
    .map((box) => {
      const { left, top, right, bottom, label } = box;
      const piece = Object.assign(document.createElement('canvas'), {
        width: right - left + 1,
        height: bottom - top + 1,
      });
      const part = piece.getContext('2d');
      const pixels = part.createImageData(piece.width, piece.height);
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const at = y * width + x;
          if (labels[at] === label)
            pixels.data.set(src.subarray(4 * at, 4 * at + 4), 4 * ((y - top) * piece.width + x - left));
        }
      part.putImageData(pixels, 0, 0);
      return piece;
    });
}

/**
 * @param {HTMLImageElement} image 原稿
 * @param {boolean} beasts 通灵兽使用两行方格，忍者使用单行长格
 * @returns {HTMLCanvasElement} 1536×1024 图集，格内留透明间隔，脚底对齐
 */
function portraitAtlas(image, beasts) {
  const out = Object.assign(document.createElement('canvas'), { width: 1536, height: 1024 });
  const c = out.getContext('2d');
  c.imageSmoothingQuality = 'high';
  const height = beasts ? 512 : 1024;
  cutIslands(image, beasts ? [3, 3] : [3]).forEach((part, i) => {
    const scale = Math.min(496 / part.width, (height - 24) / part.height);
    const w = part.width * scale,
      h = part.height * scale;
    const y = beasts ? (height - h) / 2 : height - h - 12;
    c.drawImage(part, (i % 3) * 512 + (512 - w) / 2, Math.floor(i / 3) * height + y, w, h);
  });
  return out;
}
