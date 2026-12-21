'use strict';
// Lightweight player for just the weighted mesh, rotate and translate tracks used here.
function animateFigure(canvas, id, manualImage) {
  const rig = portraitRig(id),
    mesh = rig.skins[0].attachments.figure.figure;
  const image = manualImage || new Image();
  const ctx = canvas.getContext('2d'),
    height = rig.skeleton.height;
  canvas.width = 640;
  canvas.height = height + 88;
  const parents = rig.bones.map((b) => rig.bones.findIndex((p) => p.name === b.parent));
  const source = mesh.uvs.map((v, i) => v * (i % 2 ? 1024 : 1536));
  const dest = new Float32Array(source.length);
  const idle = rig.animations.idle.bones,
    focus = rig.animations.focus.bones;
  const period = idle.core.rotate.at(-1).time;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pulse = -1000,
    last = -100;
  const start = performance.now();
  function sample(keys, t, prop) {
    if (!keys) return 0;
    let i = 1;
    while (i < keys.length && keys[i].time < t) i++;
    if (i === keys.length) return keys.at(-1)[prop];
    const a = keys[i - 1],
      b = keys[i];
    return a[prop] + ((b[prop] - a[prop]) * (t - a.time)) / (b.time - a.time);
  }
  function pose(t, burst) {
    const world = [];
    rig.bones.forEach(({ name, x, y }, i) => {
      const p = world[parents[i]] || { x: 320, y: height + 44, cos: 1, sin: 0 };
      const track = idle[name];
      const r =
        ((sample(track.rotate, t, 'angle') + sample(focus[name].rotate, burst, 'angle')) * Math.PI) / 180;
      const c = Math.cos(r),
        s = Math.sin(r);
      x += sample(track.translate, t, 'x');
      y += sample(track.translate, t, 'y');
      world.push({
        x: p.x + x * p.cos - y * p.sin,
        y: p.y - x * p.sin - y * p.cos,
        cos: c * p.cos - s * p.sin,
        sin: s * p.cos + c * p.sin,
      });
    });
    const v = mesh.vertices;
    for (let i = 0, j = 0; i < v.length; j += 2) {
      let x = 0,
        y = 0;
      for (let n = v[i++]; n > 0; n--) {
        const b = world[v[i++]],
          dx = v[i++],
          dy = v[i++],
          w = v[i++];
        x += (b.x + dx * b.cos - dy * b.sin) * w;
        y += (b.y - dx * b.sin - dy * b.cos) * w;
      }
      dest[j] = x;
      dest[j + 1] = y;
    }
  }
  // Affine maps are precomputed in texture coordinates. A subpixel overlap
  // avoids hairline gaps along antialiased triangle edges.
  const patches = [];
  for (let i = 0; i < mesh.triangles.length; i += 3) {
    const [a, b, c] = mesh.triangles.slice(i, i + 3).map((v) => v * 2);
    const x = source[a],
      y = source[a + 1],
      u = source[b] - x,
      v = source[b + 1] - y,
      w = source[c] - x,
      h = source[c + 1] - y;
    const det = u * h - w * v;
    const left = Math.max(0, x + Math.min(0, u, w) - 2),
      top = Math.max(0, y + Math.min(0, v, h) - 2);
    const box = [left, top, x + Math.max(0, u, w) - left + 2, y + Math.max(0, v, h) - top + 2];
    const path = new Path2D();
    for (const k of [a, b, c]) {
      const px = source[k],
        py = source[k + 1];
      path.lineTo(px + (px - x - (u + w) / 3) * 0.044, py + (py - y - (v + h) / 3) * 0.044);
    }
    path.closePath();
    patches.push(() => {
      const dx = dest[a],
        dy = dest[a + 1],
        q = dest[b] - dx,
        r = dest[b + 1] - dy,
        m = dest[c] - dx,
        n = dest[c + 1] - dy;
      const A = (q * h - m * v) / det,
        B = (r * h - n * v) / det,
        C = (m * u - q * w) / det,
        D = (n * u - r * w) / det;
      ctx.save();
      ctx.setTransform(A, B, C, D, dx - A * x - C * y, dy - B * x - D * y);
      ctx.clip(path);
      ctx.drawImage(image, ...box, ...box);
      ctx.restore();
    });
  }
  function renderPose(t, burst) {
    pose(t % period, burst);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const paint of patches) paint();
  }
  if (manualImage) return renderPose;
  function frame(now) {
    if (!canvas.isConnected) return;
    if (now - last >= 1000 / 30 - 1) {
      renderPose((now - start) / 1000, (now - pulse) / 1000);
      last = now;
    }
    if (!still) requestAnimationFrame(frame);
  }
  image.onload = () => requestAnimationFrame(frame);
  image.src = portraitSheets[mesh.path];
  canvas.addEventListener('click', () => {
    pulse = performance.now();
  });
}
const portraitSheets = {
  moonlegends: 'assets/moonlegends.png',
  moonwanderers: 'assets/moonwanderers.png',
  moonspirits: 'assets/moonspirits.png',
};
