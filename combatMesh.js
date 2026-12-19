'use strict';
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
