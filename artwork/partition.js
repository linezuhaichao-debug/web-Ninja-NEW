'use strict';
/**
 * @param {HTMLImageElement} image 设计底稿
 * @param {object} pose 画幅、原点、关节和前后遮挡次序
 * @returns {object} 各关节的局部区域，以及保持原始比例的透明预览
 */
function separate(image, pose) {
  const [x, y, r, b] = pose.box,
    w = r - x,
    h = b - y,
    count = w * h;
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.save();
  if (pose.outline) {
    ctx.translate(-x, -y);
    ctx.clip(new Path2D('M' + pose.outline + 'Z'));
    ctx.drawImage(image, 0, 0);
  } else ctx.drawImage(image, -x, -y);
  ctx.restore();
  const picture = ctx.getImageData(0, 0, w, h);
  const src = picture.data;
  const pixels = new Uint32Array(src.buffer);
  const neighbors = [-1, 1, -w, w];
  if (!pose.paper) for (let i = 3; i < src.length; i += 4) src[i] = Math.max(0, (src[i] - 48) * 1.36);
  if (pose.paper) {
    // 仅从外缘和较大的纸色连通区移除暖纸，保留白发和鞋袜内部的高光。
    const seen = new Uint8Array(count);
    const q = new Int32Array(count);
    const white = (k) =>
      src[4 * k] > 235 && src[4 * k + 1] > 218 && src[4 * k + 2] > 194 && src[4 * k] - src[4 * k + 2] < 49;
    for (let i = 0; i < count; i++) {
      if (seen[i] || !white(i)) continue;
      q[0] = i;
      seen[i] = 1;
      let n = 1,
        outer = false;
      for (let j = 0; j < n; j++) {
        const p = q[j];
        if (p % w === 0 || p % w === w - 1 || p < w || p >= count - w) outer = true;
        for (const d of neighbors)
          if (!seen[p + d] && white(p + d)) {
            seen[p + d] = 1;
            q[n++] = p + d;
          }
      }
      // 伏身攻击时两腿和地面笔触围成的纸色空隙不会接触画框。
      const closed = !pose.cuts && ['2', '4', '6', '23'].includes(pose.id) && n > 1900;
      if (outer || closed || (n > 1550 && q.subarray(0, n).some((k) => k >= count - 5 * w)))
        for (let j = 0; j < n; j++) pixels[q[j]] = 0;
    }
    for (let i = 0; i < count; i++) {
      const p = i * 4;
      if (!pixels[i]) continue;
      const edge = neighbors.some((d) => seen[i + d] && !pixels[i + d]);
      if (edge && src[p + 1] > 164 && src[p + 2] > 157) {
        const a = Math.max(0.08, (243 - src[p + 1]) / 82);
        for (let j = 0; j < 3; j++) src[p + j] = [255, 246, 230][j] + (src[p + j] - [255, 246, 230][j]) / a;
        src[p + 3] = 255 * a;
      }
      if (i >= count - 4 * w && src[p] > 65) pixels[i] = 0;
    }
  }
  const labels = new Uint8Array(count);
  const parts = pose.parts;
  const keys = Object.keys(parts);
  for (let k = 0; k < keys.length; k++) {
    const [, , poly] = parts[keys[k]];
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(-x, -y);
    ctx.fill(new Path2D('M' + poly + 'Z'));
    ctx.restore();
    const mask = ctx.getImageData(0, 0, w, h).data;
    for (let i = 0; i < count; i++) if (!labels[i] && mask[4 * i + 3] > 127) labels[i] = k + 1;
  }
  const flat = Object.assign(document.createElement('canvas'), { width: w, height: h });
  // 把被切线截断的细小碎片分给接边最长的邻件，防止挥臂时衣角停留在原地。
  if (pose.cuts || !pose.paper) {
    const seen = new Uint8Array(count),
      q = new Int32Array(count);
    const regions = [];
    for (let i = 0; i < count; i++) {
      if (seen[i] || src[i * 4 + 3] < 10) continue;
      const label = labels[i],
        border = new Map();
      let n = 1;
      q[0] = i;
      seen[i] = 1;
      for (let j = 0; j < n; j++) {
        const p = q[j];
        for (const d of neighbors) {
          const k = p + d;
          if (!pixels[k] || Math.abs((k % w) - (p % w)) > 1) continue;
          if (labels[k] !== label) border.set(labels[k], 1 + (border.get(labels[k]) || 0));
          else if (!seen[k]) {
            seen[k] = 1;
            q[n++] = k;
          }
        }
      }
      regions.push({ label, list: q.slice(0, n), border });
    }
    const largest = {};
    for (const { label, list } of regions) largest[label] = Math.max(largest[label] || 0, list.length);
    for (const { label, list, border } of regions) {
      if (list.length >= largest[label] || list.length >= (pose.cuts ? 1300 : 640)) continue;
      const winner = [...border].sort((a, b) => b[1] - a[1])[0];
      if (winner) for (const k of list) labels[k] = winner[0];
      else if (list.length < (pose.cuts ? 95 : pose.box[0] < 400 ? 225 : 55))
        for (const k of list) pixels[k] = 0;
    }
  }
  flat.getContext('2d').putImageData(picture, 0, 0);
  keys.push('body');
  // 当前层下方沿切边补出遮挡区。原始关节像素优先，补色不会超出轮廓。
  const pieces = keys.map((name, index) => {
    const label = name === 'body' ? 0 : index + 1;
    let l = w,
      t = h,
      right = 0,
      bottom = 0;
    const layer = new Uint32Array(count),
      q = new Int32Array(count);
    let n = 0;
    for (let i = 0; i < count; i++)
      if (labels[i] === label && src[i * 4 + 3] > 18) {
        layer[i] = pixels[i];
        q[n++] = i;
      }
    if (!n) throw Error('空部件 ' + pose.id + name);
    // 衣服下被原稿遮住的肢体补到下一关节。补片只在前景被转开时露出。
    const [px, py, , angle = 0] = parts[name] || pose.center;
    const limb = pose.cuts
      ? { backLeg: 'backFoot', leg: 'foot', arm: 'hand', offArm: 'offHand', hand: 'edge' }[name]
      : {
          hand: parts.blade ? 'blade' : parts.stick ? 'stick' : null,
          handFar: parts.bladeFar ? 'bladeFar' : parts.stickFar ? 'stickFar' : null,
        }[name];
    const fill = pose.cuts || (!pose.paper && pose.box[0] < 400);
    const bridges = [];
    if (fill) {
      const heavy = ['6', '23', '2'].includes(pose.id);
      const cloth =
        {
          1: '#fff2cf',
          3: '#775397',
          5: '#ffca47',
          6: '#981d38',
          7: '#9e4129',
          8: '#fff2cf',
          9: '#283967',
          10: '#252c4e',
          11: '#fff2cf',
        }[pose.id] || '#252c4e';
      if (limb)
        bridges.push([
          parts[limb],
          name.endsWith('eg') ? (heavy ? 53 : 37) : pose.cuts ? (heavy ? 31 : 21) : 37,
          heavy && name.endsWith('eg') ? '#252c4e' : cloth,
        ]);
      if (name === 'body') {
        // 太鼓狸的近手从尾巴前挥下。补齐被槌柄和袖口遮住的尾根及肩膀。
        if (pose.id === '7') {
          bridges.push([[151, 222], 63, '#9e4129', [112, 271]]);
          bridges.push([[168, 242], 76, '#252c4e', [161, 285]]);
        }
        const width = heavy ? 66 : pose.cuts ? 42 : 68;
        bridges.push([parts.head, width, cloth]);
        for (const key of ['leg', 'backLeg', 'arm', 'offArm', 'legFar', 'back', 'hand', 'handFar']) {
          if (!parts[key] || (pose.cuts && key.startsWith('hand'))) continue;
          const upper = key.toLowerCase().includes('arm');
          const start = upper ? [(px + parts.head[0] * 3) / 4, (py + parts.head[1] * 3) / 4] : [px, py];
          bridges.push([
            parts[key],
            pose.cuts ? (upper ? 31 : 42) : 43,
            heavy && key.endsWith('eg') ? '#252c4e' : cloth,
            start,
          ]);
        }
      }
    }
    let cursor = 0;
    for (let step = 0; step < (pose.cuts ? 14 : 16); step++) {
      const end = n;
      while (cursor < end) {
        const p = q[cursor++];
        for (const d of neighbors) {
          const j = p + d;
          if (
            !pixels[j] ||
            layer[j] ||
            Math.abs((j % w) - (p % w)) > 1 ||
            !labels[j] ||
            labels[j] >= index + 1
          )
            continue;
          layer[j] = layer[p];
          q[n++] = j;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const a = q[i] % w,
        z = Math.floor(q[i] / w);
      l = Math.min(a, l);
      right = Math.max(a, right);
      t = Math.min(z, t);
      bottom = Math.max(z, bottom);
    }
    if (bridges.length) {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(-x, -y);
      ctx.lineCap = 'round';
      for (const [dest, width, color, start = [px, py]] of bridges) {
        ctx.beginPath();
        ctx.moveTo(start[0], start[1]);
        ctx.lineTo(dest[0], dest[1]);
        ctx.lineWidth = width;
        ctx.strokeStyle = '#101328';
        ctx.stroke();
        ctx.lineWidth = width - 7;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      ctx.restore();
      const fillLayer = new Uint32Array(ctx.getImageData(0, 0, w, h).data.buffer);
      for (let i = 0; i < count; i++)
        if (!layer[i] && fillLayer[i]) {
          layer[i] = fillLayer[i];
          l = Math.min(l, i % w);
          right = Math.max(right, i % w);
          t = Math.min(t, Math.floor(i / w));
          bottom = Math.max(bottom, Math.floor(i / w));
        }
    }
    const piece = Object.assign(document.createElement('canvas'), {
      width: right - l + 1,
      height: bottom - t + 1,
    });
    piece.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(layer.buffer), w, h), -l, -t);
    const [ox, oy, s] = pose.base;
    const pos = [
      px - ox,
      oy - py,
      piece.width,
      piece.height,
      x + l + piece.width / 2 - px,
      py - y - t - piece.height / 2,
    ];
    return { name, piece, pos: [...pos.map((v) => +(v * s).toFixed(3)), angle] };
  });
  return { flat, pieces };
}

/**
 * @param {object[]} layers 本页动画附件
 * @param {number[]} size 纹理尺寸
 * @param {number} ratio 每个游戏单位的目标采样像素数
 * @returns {object} PNG 和紧凑的 atlas 区域表，附件不旋转
 */
function packLayers(layers, [width, height], ratio) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  const regions = {};
  let left = 6,
    top = 6,
    row = 0;
  for (const part of layers.sort((a, b) => b.pos[3] - a.pos[3])) {
    const { key, pos, piece } = part;
    const w = Math.ceil(pos[2] * ratio),
      h = Math.ceil(pos[3] * ratio);
    if (left + w + 6 > width) {
      left = 6;
      top += row + 12;
      row = 0;
    }
    if (top + h + 6 > height) throw Error(key + ' / 图集溢出 ' + top + ' @' + ratio);
    c.drawImage(piece, left, top, w, h);
    regions[key] = [left, top, w, h];
    left += w + 12;
    row = Math.max(row, h);
  }
  return { png: canvas.toDataURL().split(',')[1], regions, used: top + row };
}
