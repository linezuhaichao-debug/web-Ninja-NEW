'use strict';
/**
 * 动作册演示固定的三路敌阵。技能取两名同路敌人，觉醒取三个不同站位。
 * @param {CanvasRenderingContext2D} c 动作册 780 × 624 画布
 * @param {object} data 角色编号、动作、当前骨架、图集、播放器和拆件检查器
 * @returns {Function} 指定秒数的审片入口，不读玩家存档或上一次采样结果
 */
function previewSpirit(c, { id, clip, rig, images, player, inspector, reduced }) {
  const big = clip === 'awaken';
  const enemy = createPuppet(12, images.human, true);
  // 灵雨只展示队友。仙瓢回春保留友方三名和敌方三路。
  const party = id === 10 ? [0, 2, 5].map((role, i) => ({
    x: [50, 159, 97][i], y: [260, 263, 302][i], size: .64, draw: createPuppet(role, images.human, true),
  })) : [];
  const healing = id === 10 && !big;
  const points = big ? [[217, 236, 0], [352, 265, 1], [276, 301, 2]] : [[260, 260, 1], [340, 260, 1]];
  const hit = rig.animations[clip].events[0].time;
  const bones = spiritBones(rig);
  return function draw(t) {
    const age = t - hit;
    const recoil = reduced || healing ? 0 : 9 * easePhase(age, 0, .072) * (1 - easePhase(age, .08, .305));
    const foes = points.map(([x, y, lane]) => ({ x: x + recoil, y, size: .76, u: { lane } }));
    const scene = spiritStage(c, player, {
      id, big, t, h: 320, foes: healing ? [] : foes, allies: party, rowY: big || healing ? null : 260, reduced,
      preview: true, inspect: inspector.open, hidden: inspector.hidden, bones: inspector.bones ? bones : null,
    });
    c.clearRect(0, 0, 780, 624);
    c.save();
    c.scale(1.95, 1.95);
    c.imageSmoothingQuality = 'high';
    if ((!big || id !== 8) && !inspector.open) {
      // 与赤影演示取同一侧木桥，木板前沿对齐演示敌人脚下。
      const { width: w, height: h } = images.bridge;
      c.drawImage(images.bridge, .505 * w, .276 * h, .495 * w, .344 * h, 0, 0, 400, 320);
      c.fillStyle = pigment.ink + '74';
      c.fillRect(0, 0, 400, 320);
    }
    scene.back();
    if (!inspector.bones) {
      for (const p of party) {
        c.save();
        c.translate(p.x, p.y);
        c.scale(p.size, p.size);
        p.draw(c, 'idle', Math.max(0, t));
        c.restore();
      }
      for (const p of foes) {
        c.save();
        c.translate(p.x, p.y);
        c.scale(-p.size, p.size);
        c.globalAlpha *= .85;
        c.fillStyle = pigment.ink + '91';
        c.beginPath();
        c.ellipse(0, 1, 32, 4, 0, 0, fullTurn);
        c.fill();
        const hurt = !healing && !reduced && age >= 0 && age < .28;
        enemy(c, hurt ? 'hurt' : 'idle', hurt ? age : 0);
        c.restore();
      }
    }
    scene.row();
    scene.front();
    if (!healing && age >= 0 && !inspector.bones) {
      for (const p of foes) spiritShows[id].contact?.(c, p.x, p.y - 55 * p.size, p.size, age, big, reduced);
    }
    c.restore();
  };
}

/**
 * @param {object} rig 该招式独立的 Spine 定义
 * @returns {Function} 在角色局部空间画出父子连线、关节圆点和无插槽的菱形特效挂点
 */
function spiritBones(rig) {
  const visible = new Set(rig.slots.map((slot) => slot.bone));
  return (c, world) => {
    c.save();
    for (const { name, parent } of rig.bones) {
      if (!parent || parent === 'root') continue;
      const p = world[parent], q = world[name];
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(q.x, q.y);
      c.lineWidth = 2.1;
      c.strokeStyle = pigment.ink;
      c.stroke();
      c.lineWidth = 1;
      c.strokeStyle = visible.has(name) ? pigment.sky : pigment.gold;
      c.stroke();
    }
    for (const { name } of rig.bones) {
      if (name === 'root') continue;
      const p = world[name];
      c.save();
      c.translate(p.x, p.y);
      c.lineWidth = 1.1;
      c.strokeStyle = pigment.ink;
      if (visible.has(name)) {
        c.beginPath();
        c.arc(0, 0, 2.1, 0, fullTurn);
        c.fillStyle = pigment.jade;
        c.fill();
        c.stroke();
      } else {
        c.rotate(Math.PI / 4);
        c.fillStyle = pigment.gold;
        c.fillRect(-2.3, -2.3, 4.6, 4.6);
        c.strokeRect(-2.3, -2.3, 4.6, 4.6);
      }
      c.restore();
    }
    c.restore();
  };
}
