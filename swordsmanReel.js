'use strict';
/**
 * 用独立的第一关试算生成两个面具兵和伤害样本。只在打开动作册时算一次，拖动进度不触发战斗事件。
 * @param {HTMLImageElement} atlas 人形图集 @param {HTMLImageElement} background 木桥原画
 * @returns {Function} 按逻辑高度返回可重复采样的试演场地
 */
function lotusExample(atlas, background) {
  const guard = createPuppet(12, atlas, true);
  const samples = new Map();
  return (height, id = 0) => {
    if (!samples.has(id)) {
      const state = initial();
      state.roster[id] ??= newHero();
      state.team = [id, ...state.team.filter(k=>k!==id)].slice(0,3);
      const sample = startFight(state, 0, () => 0.75);
      const u = sample.units[0];
      castImpact(sample, { u, slot: u.slot, id, super: true });
      samples.set(id, sample.events.filter((e) => e.kind === 'awakening'));
    }
    const hits = samples.get(id);
    const h = 400 * height,
      size = Math.min(1.14, h / 246);
    const targets = hits.map(({ amount, target }, i) => {
      const x = 167 + 106 * i,
        floor = h * (0.73 + 0.17 * i);
      return {
        x,
        y: floor - 50 * size,
        size,
        amount,
        // 细刀光停留时保持原姿势，命中后受击动画与斩痕同步推进。
        paint(c, _silhouette, age) {
          c.save();
          c.translate(x, floor);
          c.scale(-size, size);
          c.fillStyle = pigment.ink + '99';
          c.beginPath();
          c.ellipse(0, 0, 35, 5, 0, 0, Math.PI * 2);
          c.fill();
          if (age < 0) guard(c, 'idle', 0.28 + 0.5 * i);
          else if (!target.hp) guard(c, 'down', Math.min(0.75, age));
          else guard(c, age < 0.28 ? 'hurt' : 'idle', age);
          c.restore();
        },
      };
    });
    return { background, targets };
  };
}

/**
 * 使用实战播放器串联赤影样板，关节时间与战斗相同。用等距刻度表现地面，
 * 走跑时按步幅反向移动，方便在固定相机下看清支撑脚有没有滑动。
 * @param {HTMLCanvasElement} canvas 展示画布
 * @param {HTMLImageElement} atlas 人形图集
 * @param {boolean} reduced 保留动作，减少背景位移和换装烟云
 * @param {Function} example 审片时的敌阵和伤害样本
 * @returns {object} 总时长、觉醒命中时刻、按绝对秒数定位的绘制方法
 */
function swordsmanReel(canvas, atlas, reduced, example) {
  const actions = [
    ['idle', '待机', 2.08],
    ['walk', '慢跑', 2 * swordsmanGait.walk.period],
    ['run', '疾跑', 3 * swordsmanGait.run.period],
    ['attack', '烈火斩', 0.66],
    ['skill', '焰雨阵', emberTiming.duration],
    ['awaken', '红莲一闪', LOTUS_DURATION],
    ['hurt', '受击', 0.28],
    ['down', '倒地', 1.14],
  ];
  const draw = createPuppet(0, atlas, true);
  const { ink, slate, gold, paper, mist, night, red } = pigment;
  canvas.width = 780;
  canvas.height = 520;
  const c = canvas.getContext('2d'),
    fx = inkEffects(c);
  const clocks = [0];
  for (const [, , span] of actions) clocks.push(clocks.at(-1) + span);
  const duration = clocks.at(-1);
  const travel = (t) =>
    Math.max(0, Math.min(t - clocks[1], actions[1][2])) * swordsmanGait.walk.speed +
    Math.max(0, Math.min(t - clocks[2], actions[2][2])) * swordsmanGait.run.speed;
  return {
    duration,
    hit: clocks[5] + LOTUS_HIT,
    draw(time) {
      const i = actions.findIndex((_, j) => time < clocks[j + 1]);
      const index = i < 0 ? actions.length - 1 : i;
      const [name, caption] = actions[index],
        t = time - clocks[index];
      const transition = Math.min(index === 3 ? 0.085 : 0.12, actions[index][2] * 0.25);
      const mix =
        index > 0 && index <= 3 && t < transition
          ? { clip: actions[index - 1][0], t: actions[index - 1][2], weight: 1 - easePhase(t, 0, transition) }
          : null;
      // 拉开画幅给火刃留空间，所有镜头共用脚底原点。
      const wide =
        easePhase(time, clocks[3] - 0.22, clocks[3] + 0.16) - easePhase(time, clocks[6], clocks[6] + 0.24);
      const fire =
        easePhase(time, clocks[5] - 0.17, clocks[5] + 0.34) - easePhase(time, clocks[6] - 0.33, clocks[6]);
      // 技能取景给空中展开的三把苦无预留高度，不裁掉红绸和上方的尾焰。
      const rain = easePhase(time, clocks[4] - 0.2, clocks[4] + 0.14) - easePhase(time, clocks[4] + emberTiming.hit + 0.11, clocks[5]);
      const z = reduced ? 2.23 : 3.07 - 0.45 * wide - 0.46 * fire - 0.47 * rain;
      c.resetTransform();
      c.fillStyle = mist;
      c.fillRect(0, 0, 780, 520);
      c.fillStyle = slate;
      c.fillRect(0, 438, 780, 2);
      const distance = reduced ? 0 : travel(time);
      for (let n = Math.floor(distance / 16) - 15; n < distance / 16 + 15; n++)
        c.fillRect(355 + (16 * n - distance) * z, 440, 2, n % 4 === 0 ? 13 : 6);
      if (name === 'awaken') {
        lotusScene(c, draw, t, 780, 461, reduced, undefined, example(461 / 780));
      } else {
        c.save();
        c.translate(355 - 53 * wide - 53 * rain, 438);
        c.scale(z, z);
        c.globalAlpha = 0.27;
        fx.oval(0, 0, 39, 3.5, ink);
        c.globalAlpha = 1;
        const rig = draw(c, name, t, mix, undefined, reduced);
        redCombatPreview(fx, rig, name, t, reduced);
        c.restore();
      }
      c.fillStyle = ink;
      c.fillRect(0, 466, 780, 54);
      c.font = 'bold 20px "Microsoft YaHei",sans-serif';
      c.textAlign = 'center';
      actions.forEach((a, j) => {
        const left = j * 97.5;
        if (j === index) {
          c.fillStyle = gold;
          c.fillRect(left, 466, 97.5, 54);
        }
        c.fillStyle = j === index ? ink : paper;
        c.fillText(a[1], left + 48.75, 500);
      });
      c.fillStyle = red;
      c.fillRect(0, 461, (780 * time) / duration, 5);
      c.fillStyle = name === 'awaken' ? paper : night;
      c.font = 'bold 25px "Microsoft YaHei",sans-serif';
      c.fillText('赤影   /   ' + caption, 114, 43);
      // 演示结尾淡出仅用于循环衔接，战斗内的死亡退场由战场时钟决定。
      if (time > duration - 0.22) {
        c.fillStyle = mist;
        c.globalAlpha = 1 - easePhase(duration - time, 0, 0.2);
        c.fillRect(0, 54, 780, 402);
        c.globalAlpha = 1;
      }
    },
  };
}

/**
 * @param {object} fx 同实战的笔触和命中特效 @param {object} rig 当前姿势的骨骼世界坐标
 * @param {string} clip 动作名 @param {number} t 动作秒数 @param {boolean} reduced 减少动态效果
 * @returns {void} 动作册、连播、拆件图共用一个缩窄的敌方区域，整套火阵按一次施法采样。
 */
function redCombatPreview(fx, rig, clip, t, reduced) {
  if (clip !== 'attack' && clip !== 'skill') return;
  const p = { x: clip === 'skill' ? 138 : 107, y: 0, size: 0.87 };
  const from = { x: 0, y: 0, size: 1, u: { id: 0 }, hand: rig.edge, t: t / 0.66 };
  if (clip === 'attack') {
    fx.meleeSweep(from, t - 0.29, reduced);
    if (t >= 0.29) fx.castHit(0, p.x, p.y - 55 * p.size, p.size, t - 0.29, false, reduced);
  } else {
    const { hit, duration } = emberTiming;
    const phase = t < hit ? t / hit : 1 + (t - hit) / (duration - hit);
    fx.rainLine({ ...p, x: 129, width: 154 }, t - hit, reduced);
    fx.emberMove(from, phase, reduced);
  }
}
