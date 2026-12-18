'use strict';
/**
 * 演出层使用同一动作时钟控制入场和退场。角色在遮挡最密的 0.12 秒处完全隐去，
 * 两侧各留一帧余量。拖动、暂停、跳帧均以当前绝对时间求值，不排队、不触发 hit。
 * @param {object} shot 两个独立的骨架播放器与角色编号
 * @param {CanvasRenderingContext2D} ctx 已对齐脚底与朝向的战场或动作册
 * @param {number} time 觉醒秒数
 * @param {Set<string>} hidden 动作册隐藏的部件
 * @param {boolean} reduced 减少动态时使用固定大小的印记
 * @returns {object} 当前出镜人物的关节位置
 */
function playAwakening(shot, ctx, time, hidden, reduced) {
  const { normal, awake, id } = shot;
  const t = Math.max(0, Math.min(time, 2 - time));
  if (t >= 0.26) return awake(ctx, 'awaken', time, undefined, hidden);
  const previous = t < 0.12;
  const alpha = easePhase(Math.abs(t - 0.12), 0.017, 0.088);
  const cover = id === 0 && !reduced;
  const layer = { alpha: previous ? 0 : alpha, cloud: cover };
  let pose;
  if (previous) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    pose = normal(ctx, 'idle', t, undefined, hidden);
    ctx.restore();
  }
  if (cover || !previous) {
    const incoming = awake(ctx, 'awaken', time, undefined, hidden, layer);
    if (!previous) pose = incoming;
  }
  if (!cover && !hidden?.has('pose_cloud')) {
    // 没有专属烟团的角色共用局部墨印。只遮挡当前角色，预警、血条和其他角色保持可见。
    const strength = 1 - easePhase(Math.abs(t - 0.12), 0.022, 0.12);
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.translate(0, -51);
    const r = reduced ? 48 : 18 + 46 * strength;
    ctx.fillStyle = pigment.ink;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.fill();
    if (!reduced) ctx.rotate((time < 1 ? 1 : -1) * (t - 0.12) * 7);
    ctx.strokeStyle = combatTints[combatIds.indexOf(id)] || pigment.red;
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      ctx.rotate((2 * Math.PI) / 3);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, -1, 0.83);
      ctx.stroke();
    }
    ctx.fillStyle = pigment.paper;
    ctx.beginPath();
    ctx.moveTo(-r * 1.3, r * 0.49);
    ctx.lineTo(r * 0.2, -r * 0.21);
    ctx.lineTo(r * 1.3, -r * 0.49);
    ctx.lineTo(-r * 0.2, r * 0.21);
    ctx.fill();
    ctx.restore();
  }
  return pose;
}
