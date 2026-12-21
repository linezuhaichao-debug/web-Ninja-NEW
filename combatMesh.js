'use strict';
/**
 * @param {object} region 透明原件，保持 UV、边距和画稿尺寸
 * @param {number} columns 横向格数 @param {number[]} levels 自上而下的 UV 高度
 * @param {Function} bind 返回此顶点的骨号、骨内坐标和权重，每项四个数
 * @returns {object} 外圈逆时针编号的 Spine 网格，网页和导出文件共用
 */
function combatGrid(region, columns, levels, bind) {
  const { path, x, y, width, height } = region;
  const mesh = { type: 'mesh', path, width, height, uvs: [], vertices: [], triangles: [], hull: 0 };
  const grid = [], rows = levels.length - 1;
  /** @param {number} i 网格列 @param {number} j 网格行 @returns {void} 同步登记纹理坐标与骨权重。 */
  function vertex(i, j) {
    const u = i / columns, v = levels[j];
    const weights = bind(x + width * (u - 0.5), y + height * (0.5 - v), u, j);
    grid[j * (columns + 1) + i] = mesh.uvs.length / 2;
    mesh.uvs.push(u, v);
    mesh.vertices.push(weights.length / 4, ...weights);
  }
  for (let i = 0; i < columns; i++) vertex(i, 0);
  for (let i = 0; i < rows; i++) vertex(columns, i);
  for (let i = columns; i > 0; i--) vertex(i, rows);
  for (let i = rows; i > 0; i--) vertex(0, i);
  mesh.hull = mesh.uvs.length / 2;
  for (let j = 1; j < rows; j++) for (let i = 1; i < columns; i++) vertex(i, j);
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = j * (columns + 1) + i, b = a + columns + 1;
    mesh.triangles.push(grid[a], grid[a + 1], grid[b], grid[b], grid[a + 1], grid[b + 1]);
  }
  return mesh;
}
if (typeof module !== 'undefined') module.exports = { combatGrid };

/**
 * @param {object} mesh Spine 加权网格附件（UV 左上为零，顶点相对各自的骨骼）
 * @param {object[]} bones 骨架 JSON 中按索引排列的骨骼
 * @param {object} frame 该附件在战斗图集里的矩形
 * @returns {Function} 复用顶点、UV 逆矩阵和裁剪路径的网格绘制函数。调用方已经完成姿势混合。
 */
function bindCombatMesh(mesh, bones, frame) {
  const { x, y, w, h } = frame;
  const uv = mesh.uvs.map((v, i) => v * (i % 2 ? h : w));
  const points = new Float32Array(uv.length);
  const patches = [];
  const names = bones.map(b => b.name);
  for (let i = 0; i < mesh.triangles.length; i += 3) {
    const a = mesh.triangles[i] * 2, b = mesh.triangles[i + 1] * 2, c = mesh.triangles[i + 2] * 2;
    const u = uv[a], v = uv[a + 1];
    const du = uv[b] - u, dv = uv[b + 1] - v, eu = uv[c] - u, ev = uv[c + 1] - v;
    const det = du * ev - dv * eu;
    const cut = new Path2D();
    // 在原图内略微重叠，防止缩到战场尺寸后相邻三角形的抗锯齿边缘出现裂缝。
    for (const k of [a, b, c]) {
      cut.lineTo(uv[k] + (uv[k] - u - (du + eu) / 3) * 0.085,
        uv[k + 1] + (uv[k + 1] - v - (dv + ev) / 3) * 0.085);
    }
    cut.closePath();
    patches.push((ctx, atlas) => {
      const px = points[a], py = points[a + 1];
      const bx = points[b] - px, by = points[b + 1] - py;
      const cx = points[c] - px, cy = points[c + 1] - py;
      const A = (bx * ev - cx * dv) / det, B = (by * ev - cy * dv) / det;
      const C = (cx * du - bx * eu) / det, D = (cy * du - by * eu) / det;
      ctx.save();
      ctx.transform(A, B, C, D, px - A * u - C * v, py - B * u - D * v);
      ctx.clip(cut);
      ctx.drawImage(atlas, x, y, w, h, 0, 0, w, h);
      ctx.restore();
    });
  }
  /**
   * @param {CanvasRenderingContext2D} ctx 角色坐标系 @param {HTMLImageElement} atlas 图集
   * @param {object} world 已插值的世界骨骼表 @returns {void} 以骨骼权重求点，保留镜像、相机与透明度。
   */
  return (ctx, atlas, world) => {
    const v = mesh.vertices;
    for (let i = 0, j = 0; i < v.length; j += 2) {
      let x = 0, y = 0;
      for (let n = v[i++]; n > 0; n--) {
        const bone = world[names[v[i++]]];
        const dx = v[i++], dy = v[i++], weight = v[i++];
        x += (bone.x + bone.size * (dx * bone.c + dy * bone.s)) * weight;
        y += (bone.y + bone.size * (dx * bone.s - dy * bone.c)) * weight;
      }
      points[j] = x;
      points[j + 1] = y;
    }
    for (const draw of patches) draw(ctx, atlas);
  };
}
