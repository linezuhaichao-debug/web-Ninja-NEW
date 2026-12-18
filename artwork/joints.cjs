'use strict';
/** 把画稿上标注的圆形关节和着力点装到战场坐标中，输出只含整件的 Spine 区域。 */
const round = (n) => +n.toFixed(5);
const rad = Math.PI / 180;

/**
 * @param {string[]} keys 此角色的九件图和法术图的索引表，编号从 1 开始
 * @returns {object} 按绘制顺序添加部件、测量连接点、沿两个关节放置肢段的工具
 */
function assembly(keys) {
  const parts = {};
  /**
   * @param {string} name 骨骼名
   * @param {number} cell 原件格号，10 起为法术图
   * @param {number[]} pivot 转轴的战场坐标 [右, 上]
   * @param {number[]} dimensions 画面宽高，均为正值
   * @param {number[]} origin 转轴在原件上的位置，以左上为零、右下为一
   * @param {number} angle 绑定姿势顺时针角
   * @param {boolean} mirror 是否给另一侧的肢体左右翻面
   * @returns {Function} 原件上的归一化坐标到战场位置的映射
   */
  function put(name, cell, [x, y], [w, h], [u = 0.5, v = 0.5] = [], angle = 0, mirror = false) {
    const c = Math.cos(angle * rad),
      s = Math.sin(angle * rad);
    const at = (a, b) => {
      const dx = (a - u) * w * (mirror ? -1 : 1),
        dy = (b - v) * h;
      return [x + dx * c - dy * s, y - dx * s - dy * c];
    };
    const [cx, cy] = at(0.5, 0.5);
    if (!keys[cell] || parts[name]) throw Error('部件编号错误 ' + name + ' ' + cell);
    parts[name] = [keys[cell], ...[x, y, w, h, cx - x, cy - y, -angle].map(round), mirror ? -1 : 1];
    return at;
  }
  /**
   * 以原稿上两个关节中心为基准，令上下两段的关节在任意角度共用同一转轴。
   * @param {string} name 肢段名
   * @param {number} cell 原件格号
   * @param {number[]} a 起点战场坐标
   * @param {number[]} b 终点战场坐标
   * @param {number[]} marks 归一化的原画起点、终点以及参考宽高比
   * @returns {Function} 映射原件上的其他点
   */
  function link(name, cell, a, b, [x, y, u, v, ratio]) {
    const dx = b[0] - a[0],
      dy = a[1] - b[1];
    const sx = (u - x) * ratio,
      sy = v - y;
    const h = Math.hypot(dx, dy) / Math.hypot(sx, sy);
    const angle = (Math.atan2(dy, dx) - Math.atan2(sy, sx)) / rad;
    return put(name, cell, a, [h * ratio, h], [x, y], angle);
  }
  return { parts, put, link };
}
module.exports = assembly;
