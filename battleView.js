'use strict';
const contractRealms = createContractRealms('assets/contract-realms.webp');
const battleAtlas = new Image();
battleAtlas.src = 'assets/duel.png';
const puppets = new Map(combatIds.map((id) => [id, createPuppet(id, battleAtlas)]));
const tint = (id) => combatTints[combatIds.indexOf(id)] || pigment.gold;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
let combatNoise;
/** @returns {AudioBuffer} 全部打击声共用的短白噪声，首次播放时建立。 */
function battleNoise() {
  if (!combatNoise) {
    combatNoise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.32), audio.sampleRate);
    const data = combatNoise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return combatNoise;
}
function battleSound(heavy, ring) {
  if (!audio || !s.sound) return;
  const t = audio.currentTime;
  battleNoise();
  const duration = heavy ? 0.27 : 0.135;
  function play(node, out, vol, d) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
    out.connect(gain).connect(audio.destination);
    node.start(t);
    node.stop(t + d);
  }
  const noise = audio.createBufferSource(),
    filter = audio.createBiquadFilter();
  noise.buffer = combatNoise;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(heavy ? 1700 : 4900, t);
  filter.frequency.exponentialRampToValueAtTime(340, t + duration);
  noise.connect(filter);
  play(noise, filter, heavy ? 0.44 : 0.22, duration);
  for (const n of ring ? [1850, 2750, 3400, 110] : [heavy ? 147 : 260]) {
    const o = audio.createOscillator();
    o.frequency.setValueAtTime(n, t);
    o.frequency.exponentialRampToValueAtTime(n > 1000 ? n * 0.98 : 48, t + duration);
    play(o, o, n > 1000 ? 0.028 : heavy ? 0.19 : 0.09, ring ? 0.4 : duration);
  }
}
function battlePainter(canvas, f) {
  const ctx = canvas.getContext('2d'),
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 用现有翡翠和金色调出亮绿，和查克拉的青蓝色区分。按编号给发饰、高盔和斗笠留空。
  ctx.save();
  ctx.fillStyle = pigment.jade; // 旧版 WebView 不识别混色表达式时保留翡翠绿。
  ctx.fillStyle = `color-mix(in hsl, ${pigment.jade} 70%, ${pigment.gold})`;
  const allyGreen = ctx.fillStyle;
  ctx.restore();
  const headClearance = [40, 39, 49, 46, 40, 45];
  let bridgeLine,
    height = 650,
    scale = 1,
    fx = [],
    shake = 0,
    zoom = 0,
    lastSound = -1;
  /**
   * @param {DOMRectReadOnly} r 未应用 CSS 缩放的画布布局框。选卷时仅缩放显示尺寸。
   * @returns {boolean} 仅在像素缓冲被重建，需要重绘时返回真。
   */
  function resize(r) {
    if (!r.width || !r.height) return false;
    height = (400 * r.height) / r.width;
    // 战场和桥面共享同一条地平线。独立的动作预览没有战斗样式，沿用相同默认值。
    bridgeLine = parseFloat(getComputedStyle(canvas).getPropertyValue('--bridge-line')) || 0.715;
    scale = Math.min(3, (r.width * devicePixelRatio) / 400);
    if (canvas.width === Math.round(400 * scale) && canvas.height === Math.round(height * scale)) return false;
    canvas.width = Math.round(400 * scale);
    canvas.height = Math.round(height * scale);
    return true;
  }
  resize(canvas.getBoundingClientRect());
  const observer = new ResizeObserver(([entry]) => {
    // 手机地址栏收放也会触发尺寸变化。暂停、选卷时没有下一帧可补画。
    if (resize(entry.contentRect)) draw(0);
  });
  observer.observe(canvas);
  const tau = Math.PI * 2;
  const vfx = inkEffects(ctx);
  function ellipse(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, tau);
    ctx.fill();
  }
  function label(str, x, y, size, color, font = 'Brush, KaiTi, serif') {
    ctx.font = 'bold ' + size + 'px ' + font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = pigment.ink + 'e8';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function stroke(points, color, w) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  /**
   * @param {object} u 战斗单位，含所属路线和阵营。
   * @returns {object} 400 宽逻辑画布上的脚底坐标与缩放。投影、落地特效和人物共用落点。
   */
  function spot(u) {
    const { boss, lane } = u;
    // The illustrated encounter spreads the two sides across the full bridge.
    // World coordinates (range, targeting and reinforcement AI) stay unchanged.
    const duel = f.wave === FINAL_WAVE && stages[f.index].boss === 6;
    return {
      u,
      x: u.x + (duel ? boss ? 73 : [-25,0,6][lane] : 0),
      y: height * (bridgeLine + (duel ? boss ? .18 : [.085, .068, .227][lane] : .055 + .086 * lane)),
      size:
        (boss ? 1.44 : u.enemy ? 0.76 : u.id === 2 ? 1.01 : 0.94) *
        (0.94 + lane * 0.05) *
        Math.min(1.12, height / 434),
      boss,
    };
  }
  const history = new WeakMap();
  // 觉醒期间战场时钟冻结。命中事件交给演出时钟消费，避免收势后再次播放普通跳字。
  const sceneHits = new Map(), healing = new Map();
  let rushed = false, lastNote = -1;
  function castTime(dt, hit, end, contact) {
    // A fallen ally's double shares the same two contact frames as a living caster.
    return dt < hit ? (dt / hit) * contact : contact + (2 - contact) * easePhase(dt, hit + 2 / 60, end);
  }
  function swingTime(t) {
    // Only pin the rig sample. Damage and actor movement run on the battle clock.
    if (t >= 0.29) t = 0.29 + 0.37 * clamp01((t - 0.29 - 2 / 60) / (0.37 - 2 / 60));
    return t / 0.66;
  }
  // A wind-up waits for the player's choice. Only actions that have
  // connected get to finish, and those poses must never play twice.
  function recovery(action) {
    return action?.hitOffset == null ? 0 : f.extraTime - action.hitOffset;
  }
  /**
   * @param {object} p 起始站位 @param {object} target 追击目标
   * @param {number} progress 蓄力进度 @param {number} follow 收招进度
   * @returns {object} 跨排突进与回跳的位置，air 保留脚底阴影距地面的高度。
   */
  function chase(p, target, progress, follow) {
    const { u } = p;
    const dest = spot(target || u);
    const close = u.id !== 1 && u.id !== 5;
    const reach = [94, 0, 94, 74, 100, 0][u.id] * p.size;
    const launch = u.id === 4 ? 0.68 : u.id === 3 ? 0.46 : 0.29;
    const dash = easePhase(progress, launch, 1);
    const retreat = easePhase(follow, 0.24, 0.99);
    const travel = dash - retreat;
    const dx = close ? dest.x - p.x - reach : 13;
    const x = p.x + travel * dx;
    const y = p.y + (close ? travel * (dest.y - p.y) : 0);
    const jump = clamp01((progress - 0.22) / 0.78);
    const heightLimit = Math.min(height * 0.16, [5, 3, 6, 13, 7, 0][u.id]);
    let air = 4 * jump * (1 - jump) * heightLimit;
    if (close) air += Math.min(21, Math.abs(dx) * 0.22 + 7) * 4 * retreat * (1 - retreat);
    return { x, y: y - air, air };
  }
  function actor(u) {
    const p = spot(u),
      now = f.time + recovery(u.action),
      a = u.action && now < u.action.end ? u.action : null,
      side = u.enemy ? -1 : 1,
      // 破防末帧的受击不能延续到韧性恢复后。觉醒镜头也沿用本帧判定。
      armored = hasBossArmor(u, f.time),
      hurt = armored ? Infinity : f.sceneTime - u.hurt,
      broken = u.broken > f.time,
      death = f.sceneTime - u.dead;
    let x = p.x,
      y = p.y,
      clip = 'idle',
      t = f.sceneTime + u.slot * 0.58,
      air = 0;
    if (f.transition && u.hp) return { ...p, clip, t, side, armored, air, opacity: 1 };

    if (u.hp && a?.ult) {
      const dt = now - a.start;
      const hit = a.hit - a.start, end = a.end - a.start;
      const progress = dt / hit;
      const follow = clamp01((dt - hit) / (end - hit));
      clip = 'skill';
      t = castTime(dt, hit, end, .93);
      // 焰雨阵的腾空和落掌都在骨架内完成，根节点保留原站位。
      // 不动阵以自身脚下为震源，地裂通向目标行。压住锤头时两脚不能跟随通用突进滑行。
      if (!reduced && u.id !== 0 && u.id !== 2) {
        ({ x, y, air } = chase(p, a.target, progress, follow));
      }
    } else if (!u.hp) {
      clip = 'down';
      t = death;
      // A reinforcement can fall right at the edge of the screen.
      const room = 83 * p.size;
      const landing = Math.max(room, Math.min(400 - room, p.x - side * (reduced ? 0 : 31)));
      x += (landing - p.x) * easePhase(death, 0, 0.42);
      if (!reduced) {
        air = Math.sin(Math.min(1, death / 0.47) * Math.PI) * 24;
        y -= air;
      }
    } else if (broken) {
      clip = 'break';
      t = BREAK_DURATION - (u.broken - f.time);
      y -= Math.sin(Math.min(1, t / 0.61) * Math.PI) * 35;
      // 首领的破防动作在 0.78 秒落定。只混入此后命中的后仰，保留原屈身姿势和起身时刻。
      // 觉醒在独立镜头中已播过受击，回到战场只保留落地反馈。
      if (u.boss && !reduced && hurt < 0.25 && t - hurt >= 0.78 && u.hurt !== u.slam) {
        const weight = easePhase(hurt, 0, 0.06) * (1 - easePhase(hurt, 0.09, 0.25));
        p.blend = { clip: 'hurt', t: hurt, weight: weight * easePhase(u.broken - f.time, 0, 0.1) };
      }
    } else if (a) {
      const until = a.hit - now,
        dt = now - a.start;
      if (u.id === 0 && !reduced) {
        // 保留烈火斩原有的追身距离、跨排突进和回跳，按普攻的命中与收势时钟重排。
        ({ x, y, air } = chase(p, a.target, dt / 0.29, -until / 0.37));
      } else if (a.basic === 'close' && !reduced) {
        const dest = spot(a.target);
        let travel = until > 0 ? clamp01((0.26 - until) / 0.18) : clamp01(1 - (-until - 0.105) / 0.258);
        travel = travel * travel * (3 - 2 * travel);
        const inDuel = f.wave === FINAL_WAVE && stages[f.index].boss === 6;
        const reach = inDuel ? (p.boss ? 122 : 110) :
          (dest.boss || p.boss ? 88 : u.enemy ? 65 : 80) * Math.min(1, height / 490);
        const step = Math.max(0, side * (dest.x - p.x) - reach);
        // 敌人按目标实际纵深出刀，收势后退回阵线，不改变战斗中的行号和站位。
        x += side * (u.enemy ? step : Math.min(58, step)) * travel;
        const laneShift = u.enemy || dest.y > p.y ? 1 : 0.72;
        air = Math.sin(travel * Math.PI) * 6;
        y += (dest.y - p.y) * travel * laneShift * (inDuel ? .22 : 1) - air;
      }
      clip = 'attack';
      // Enemy warnings stretch only the anticipation, never restart it.
      const windup = a.hit - a.start - 0.17;
      t = until > 0.17 ? (0.12 * dt) / windup : 0.29 - until;
      // 群攻沿用原有预警和收招时长，按比例映射到独立大招的蓄力、命中和恢复。
      if (a.all && u.enemy) {
        clip = 'skill';
        t = castTime(dt, a.hit - a.start, a.end - a.start, 0.93);
      }
    } else if (hurt < 0.25) {
      clip = 'hurt';
      t = hurt;
    } else if (f.outro && !u.enemy && !f.lost && f.time >= f.outro.titleAt) {
      clip = 'win';
      t = f.time - f.outro.titleAt;
    } else if (u.moving && !reduced) {
      clip = 'run';
      t = now + u.slot * 0.12;
    }
    if (!armored && u.enemy && u.hp && f.sceneTime - u.slam < 0.34 && !reduced) {
      const bounce = Math.sin((Math.PI * (f.sceneTime - u.slam)) / 0.34);
      air += bounce * 18;
      y -= bounce * 18;
    }
    if (hurt < 0.19 && !reduced) x -= side * Math.sin((hurt / 0.19) * Math.PI) * 10;
    if (!reduced && u.enemy && u.spawn > 0 && u.hp && !u.hurt && !a && !f.outro) {
      // The first stride starts at the right edge, after the ink has cleared.
      const enter = clamp01((now - u.spawn) / 0.24);
      x += (u.boss ? 113 : 58) * (1 - enter) ** 2;
    }
    if (clip === 'attack') t = swingTime(t);
    return {
      ...p,
      x,
      y,
      clip,
      t,
      side,
      armored,
      air,
      opacity: u.hp ? 1 : 1 - easePhase(death, DOWN_HOLD, DOWN_DURATION),
    };
  }
  /**
   * @param {number} id 角色编号，常态和觉醒共用动作册的骨架入口
   * @param {number} x 脚底横坐标 @param {number} y 脚底纵坐标
   * @param {number} sz 带朝向的横向比例 @param {number} sy 纵向比例
   * @param {string} clip 动作名 @param {number} t 战场采样相位
   * @param {number} opacity 不透明度 @param {object} [blend] 前一动作的混合姿势
   * @returns {object} 武器在战场的位置与朝向，以及当前帧的头部骨骼。骨骼只在本次采样后立即读取。
   */
  function puppet(id, x, y, sz, sy, clip, t, opacity, blend) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(sz, sy);
    const { edge, head } = puppets.get(id)(ctx, clip, t, blend, undefined, reduced);
    ctx.restore();
    return { hand: { x: x + edge.x * sz, y: y + edge.y * sy, c: edge.c, s: edge.s }, head };
  }
  /**
   * 人物全部绘制完再画头顶血条，避免前排的动作遮住后排血量。首领沿用顶部总血条。
   * @param {object[]} actors 本帧已按景深排序的实战单位，不含分身。
   * @returns {void}
   */
  function drawHealthBars(actors) {
    const width = 40, height = 5, gap = 2;
    const bars = actors.filter(p => p.u.hp && !p.boss && p.barX != null).sort((a, b) => b.barY - a.barY);
    // 从低到高排布。两名角色近身时只抬高上方一条，不挪动人物，也不把位置写回下一帧。
    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i], u = bar.u;
      bar.barX = Math.max(1 + width / 2, Math.min(399 - width / 2, bar.barX));
      for (let j = 0; j < i; j++) {
        const other = bars[j];
        if (Math.abs(bar.barX - other.barX) < width + gap)
          bar.barY = Math.min(bar.barY, other.barY - height - gap);
      }
      const left = bar.barX - width / 2;
      ctx.fillStyle = pigment.ink;
      ctx.fillRect(left, bar.barY, width, height);
      ctx.fillStyle = u.enemy ? pigment.red : allyGreen;
      ctx.fillRect(left + 1, bar.barY + 1, (width - 2) * clamp01(u.hp / u.max), height - 2);
    }
  }
  function transition(p) {
    const prev = history.get(p.u);
    if (prev) {
      if (p.clip === 'run') {
        const speed = swordsmanGait.run.speed;
        p.t = prev.clip === 'run' ? (prev.t + ((p.x - prev.x) * p.side) / (speed * p.size) + 0.52) % 0.52 : 0;
      }
      if (p.u.enemy && p.u.frozenUntil > f.time && p.clip === 'idle') p.t = prev.clip === 'idle' ? prev.t : 0;
      if (prev.clip !== p.clip) {
        prev.blend = { clip: prev.clip, t: prev.t, dx: prev.x - p.x, dy: prev.y - p.y, start: f.sceneTime };
      }
      if (prev.blend) {
        const b = prev.blend;
        b.weight = 1 - easePhase(f.sceneTime - b.start, 0, 0.095);
        if (b.weight > 0) {
          p.x += b.dx * b.weight;
          p.y += b.dy * b.weight;
          p.blend = b;
        } else prev.blend = null;
      }
      prev.x = p.x;
      prev.y = p.y;
      prev.t = p.t;
      prev.clip = p.clip;
    } else history.set(p.u, { x: p.x, y: p.y, t: p.t, clip: p.clip });
    return p;
  }
  /** @param {object} p 当前姿势 @param {boolean} silhouette 反白帧只保留剪影 @returns {void} */
  function fighter(p, silhouette = false) {
    const { x, y, size, side, clip, t, u, opacity } = p;
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    const footprint = 1 - 0.38 * clamp01(p.air / 70);
    ellipse(x, y + p.air + 1, 37 * size * footprint, 7 * size * footprint, pigment.ink + 'aa');
    const a = u.action;
    if (!silhouette && u.enemy && a && !a.done) {
      const r = clamp01((f.time - a.start) / (a.hit - a.start));
      ellipse(x, y, 44 * size, 10 * size, pigment.red + '45');
      ctx.beginPath();
      ctx.ellipse(x, y, 44 * size, 10 * size, 0, 0, tau * r);
      ctx.strokeStyle = pigment.ink;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = pigment.red;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = pigment.paper;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    if (!silhouette && !u.enemy && u.hp && f.guard > f.time) {
      ellipse(x, y - 49 * size, 43 * size, 60 * size, pigment.gold + '44');
      ctx.strokeStyle = pigment.gold;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    if (!silhouette && !u.enemy && u.hp && f.buff > f.time) {
      const tip = y - 77 * size;
      for (let i = 0; i < 2; i++) {
        const off = tip + i * 6;
        vfx.shape(
          [
            [x - 37, off],
            [x - 29, off - 6],
            [x - 21, off],
            [x - 21, off + 4],
            [x - 29, off - 1],
            [x - 37, off + 4],
          ],
          pigment.gold,
        );
      }
    }
    const { hand, head } = puppet(u.id, x, y, size * side, size, clip, t, 1, p.blend);
    p.hand = hand;
    // 忍者前倾、腾空时取混合后的头骨位置，避免血条滞留在起跳点。
    if (!u.enemy && u.hp) {
      p.barX = x + head.x * size;
      p.barY = y + (head.y - headClearance[u.id] * head.size) * size;
    }
    if (!silhouette && clip === 'attack' && a.basic === 'fan' && !a.done) {
      const target = spot(a.target);
      clanFan(ctx,battleAtlas,u.id,p.hand,{x:target.x,y:target.y-52*target.size},f.time-a.hit);
    }
    if (!silhouette && u.enemy && u.hp && f.phase !== 'fall') {
      if (u.frozenUntil > f.time) vfx.spires(x, y, 31 * size, 1, inkPalette[7], true);
      const yy = y - 119 * size;
      p.barX = x;
      p.barY = yy;
      if (u.broken > f.time || u.frozenUntil > f.time)
        label(u.broken > f.time ? '破防' : '冰封', x, yy - 11, 17, pigment.paper);
      const opening = bossOpening(u, f.time);
      if (opening && u.frozenUntil <= f.time)
        label('◇ ' + opening.cue, Math.min(324, x), yy - 10, 16, pigment.gold);
      if (u.burn > f.time)
        for (let i = 0; i < 10; i++) {
          const r = (f.time * 1.8 + i * 0.13) % 1;
          ellipse(
            x + Math.sin(i * 26 + r) * 23,
            y - r * 50,
            3 * (1 - r),
            6 * (1 - r),
            i % 2 ? pigment.red + 'c9' : pigment.gold + 'b3',
          );
        }
    }
    ctx.restore();
  }
  /**
   * @param {object} cast 已开始的忍者普通技能，觉醒和通灵兽由各自镜头绘制。
   * @param {number} t 技能起手后经过的战斗秒数。
   * @param {object[]} actors 当帧各角色的姿势和落点。
   * @returns {void}
   */
  function showMove(cast, t, actors) {
    const { hit, duration: end } = skillTiming(cast.id);
    if (t < 0 || t >= end) return;
    const { id, u } = cast;
    const allies = actors.filter((p) => !p.u.enemy && p.u.hp);
    // 前摇只向选中行发射。命中后沿用已结算的名单，避免把刚入场的增援画成受击者。
    const foes = castFoes(cast, actors);
    const focus = foes.find((p) => p.u === cast.target) || foes[0];
    const caster = actors.find((p) => p.u === u);
    // 一行共用一个落点，不跟随被击退的单个目标。雪樱的风场覆盖友方。
    const field = (from) => {
      if (!from?.hand) return;
      if (id === 0) {
        const phase = t < hit ? t / hit : 1 + (t - hit) / (end - hit);
        return vfx.emberMove(from, phase, reduced);
      }
      const area = id === 1
        ? {x:100, y:height*.86, width:188, size:1}
        : {x:290, y:cast.target ? spot(cast.target).y : focus?.y ?? height*.81, width:212, size:Math.min(1,height/500)};
      clanField(ctx,battleAtlas,id,from,area,t-hit,reduced);
    };
    if (!u.hp) {
      const ghost = { ...caster, x: u.x, y: spot(u).y - (id === 2 ? 0 : 0.08 * height), t: castTime(t, hit, end, 0.93) };
      ghost.hand = puppet(id, ghost.x, ghost.y, ghost.size, ghost.size, 'skill', ghost.t, 0.68).hand;
      field(ghost);
    } else field(caster);
    if (t >= hit && id === 1) for (const p of allies) vfx.recovery(p, t - hit, reduced);
  }
  function effectTime(e) {
    return (e.cast ? f.time + recovery(e.cast) : f.sceneTime) - e.at;
  }
  function effect(e, actors) {
    const t = effectTime(e);
    // 通灵兽已在战场按深度合成，逐事件只处理忍者出招和实际受击。
    if (e.type === 'summon') return;
    if (e.type === 'cast') {
      if (!f.outro || e.cast.hitOffset != null) showMove(e.cast, t, actors);
      return;
    }
    if (e.type === 'finish') {
      ctx.save();
      const accent = f.lost ? pigment.red : pigment.gold;
      const y = Math.max(148, height * 0.35);
      ctx.globalAlpha = easePhase(t, 0, 0.1) * easePhase(RESULT_HOLD - t, 0, 0.15);
      ctx.translate(200, y);
      if (!reduced) ctx.scale(0.78 + 0.22 * easePhase(t, 0, 0.15), 1);
      ctx.translate(-200, -y);
      vfx.shape(
        [
          [60, y - 21],
          [357, y - 26],
          [330, y - 9],
          [350, y - 10],
          [321, y + 24],
          [51, y + 21],
          [76, y + 5],
          [47, y + 6],
        ],
        pigment.ink,
      );
      vfx.shape([[60, y - 21], [202, y - 27], [357, y - 26], [175, y - 21]], accent);
      vfx.shape([[51, y + 21], [321, y + 24], [270, y + 27]], accent);
      for (const x of [128, 272]) {
        vfx.shape([[x - 6, y], [x, y - 6], [x + 6, y], [x, y + 6]], accent);
      }
      label(f.lost ? '败 北' : '胜 利', 200, y, 36, f.lost ? pigment.paper : pigment.gold);
      ctx.restore();
      return;
    }
    const { x, y, size } = e.pos,
      cy = y - size * 55;
    if (e.callout && t < 0.58) {
      ctx.save();
      ctx.globalAlpha = clamp01((0.58 - t) * 5);
      label('连 携', 327, height * 0.46 - t * 22, 26, pigment.gold);
      ctx.restore();
    }
    const bolt = ['bolt', 'storm'].includes(e.kind);
    const strong = e.crit || ['link', 'ult', 'pet', 'storm', 'shadow', 'flame', 'awakening'].includes(e.kind);
    const color =
      e.kind === 'awakening'
        ? pigment.gold
        : bolt
          ? pigment.sky
          : ['flame', 'burn'].includes(e.kind)
            ? pigment.red
            : e.kind === 'pet'
              ? pigment.gold
              : tint(e.u?.id);
    ctx.save();
    const ninjaCut = e.kind === 'cut' && e.school < 6;
    const technique = ninjaCut || e.kind === 'pet' || e.kind === 'ult' || e.kind === 'awakening';
    // 整行特效由施法事件绘制一次，每个命中事件只负责自己的跳字。
    if (technique && t < 0.48 && !(e.school < 6 && e.kind === 'ult')) {
      const hit = actors.find((p) => p.u === e.target) || e.pos;
      if (ninjaCut && e.school !== 0) clanTouch(ctx,battleAtlas,e.school,hit.x,hit.y-55*hit.size,t,reduced);
      else vfx.castHit(e.school, hit.x, hit.y - 55 * hit.size, hit.size, t, e.kind === 'awakening', reduced);
    }
    if (e.type === 'break') {
      ctx.globalAlpha = clamp01(0.8 - t * 1.5);
      ctx.translate(x, y);
      ctx.scale(size * 0.68, size * 0.24);
      for (let j = 0; j < 10; j++) {
        ctx.rotate(0.628);
        stroke(
          [
            [0, 0],
            [33, 12],
            [48, 2],
            [90, 13],
          ],
          pigment.gold,
          2,
        );
      }
    } else if (!technique && e.type === 'hit' && t < 0.36) {
      if (['shadow', 'link'].includes(e.kind))
        puppet(
          e.u.id,
          x - 100,
          y - 18 - (e.u.slot % 3) * 15,
          1,
          1,
          'attack',
          swingTime(0.29 + t),
          0.66 - t * 1.65,
        );
      ctx.globalAlpha = 1 - t / 0.36;
      const melee = e.basic === 'close' || e.basic === 'distant';
      if (t < 0.1) {
        ctx.save();
        ctx.translate(x, cy);
        ctx.rotate(e.angle);
        const k = (strong ? 0.8 : 0.55) * Math.min(1, size);
        ctx.scale(k, k);
        const impact = [
          [-48, 16],
          [-17, -2],
          [-22, -25],
          [-4, -13],
          [9, -42],
          [11, -12],
          [48, -19],
          [18, 1],
          [26, 23],
          [6, 11],
          [-9, 38],
          [-12, 10],
        ];
        vfx.shape(impact, pigment.ink);
        ctx.scale(0.75, 0.75);
        vfx.shape(impact, pigment.paper);
        ctx.restore();
      }
      if (bolt) {
        const pts = [[x + 11, cy]];
        for (let j = 1; j <= 12; j++) pts.push([x + Math.sin(j * 47 + t * 39) * 20, cy - j * 25]);
        stroke(pts, pigment.slate, 8);
        stroke(pts, pigment.paper, 2.5);
      }
      ctx.translate(x, cy);
      if (melee) vfx.meleeImpact(e.school, size, t, e.basic === 'distant', reduced);
      ctx.rotate(e.angle);
      const r = (e.kind === 'cut' || e.kind === 'enemy' ? 31 : strong ? 72 : 49) * Math.min(1, 0.45 + t * 11);
      if (e.kind === 'flame') {
        for (let i = 0; i < 17; i++) {
          const k = ((i * 23) % 17) / 17,
            dx = (k - 0.5) * 146,
            dy = Math.sin(3 * k + 12 * t) * 14 - 96 * t;
          ctx.fillStyle = i % 2 ? pigment.red : pigment.wine;
          ctx.beginPath();
          ctx.moveTo(dx - 14, dy + 25);
          ctx.quadraticCurveTo(dx - 8, dy - 28, dx + 30, dy - 55 - k * 50);
          ctx.quadraticCurveTo(dx, dy - 7, dx + 15, dy + 12);
          ctx.fill();
        }
      }
      if (!melee && e.kind !== 'burn') {
        ctx.beginPath();
        ctx.moveTo(-r, 20);
        ctx.quadraticCurveTo(0, -29, r, -12);
        ctx.quadraticCurveTo(4, -8, -r, 20);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-r, 20);
        ctx.quadraticCurveTo(0, -20, r, -12);
        ctx.strokeStyle = pigment.paper;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      for (let j = 0; j < (strong ? 8 : 4); j++) {
        ctx.rotate(2.4);
        const d = (10 + t * 220) * (0.42 + (j % 5) * 0.21);
        ellipse(d, 0, 6 * (1 - t / 0.36), 1.5, j % 2 ? color : pigment.gold);
      }
    }
    ctx.restore();
    if (e.amount && t < 0.62) {
      ctx.save();
      // Keep the held contact frames clear before numbers rise above the strike.
      ctx.globalAlpha = clamp01((0.62 - t) * 5) * (reduced ? 1 : easePhase(t,2/60,.08));
      const heal = e.type === 'heal',
        bad = e.u.enemy;
      const sz = (strong ? 21 : 16) * (1 + 0.2 * Math.max(0, 1 - t * 7));
      label(
        (heal ? '+' : bad ? '−' : '') + e.amount,
        Math.max(31, Math.min(365, x + e.offset)),
        cy - 29 - 64 * Math.sqrt(t),
        sz,
        heal ? pigment.jade : bad ? pigment.amber : strong ? pigment.gold : pigment.paper,
        'Georgia,serif',
      );
      ctx.restore();
    }
  }
  /** @param {boolean} cinematic 觉醒镜头是否已接手本帧的音效和跳字 @returns {void} */
  function handle(cinematic) {
    if (!cinematic) {
      sceneHits.clear();
      healing.clear();
      rushed = false;
      lastNote = -1;
    } else if (lotusPlaying(f) && !rushed && f.awake.elapsed >= lotusRush.start) {
      rushed = true;
      battleSound(false, false);
    }
    const score = cinematic && ninjaPlaying(f) && !lotusPlaying(f);
    if (score) {
      clanSound(f.awake.cast.id, lastNote, f.awake.elapsed);
      lastNote = f.awake.elapsed;
    }
    for (const e of f.events) {
      if (e.type === 'awaken') {
        // 之前的普攻跳字随切镜结束，避免时停把旧数字留在穿阵镜头里。
        if (cinematic) fx = fx.filter((old) => !old.amount);
        if (!score) battleSound(true, true);
        continue;
      }
      if (cinematic && e.type === 'heal') {
        healing.set(e.u, (healing.get(e.u) || 0) + e.amount);
        continue;
      }
      if (cinematic && e.kind === 'awakening') {
        if (!sceneHits.size) {
          if (!score) battleSound(true, true);
          lastSound = f.sceneTime;
        }
        sceneHits.set(e.target, { ...e, elapsed: f.awake.elapsed });
        continue;
      }
      // 破防状态已由战斗结算，留给当前觉醒的受击特效，恢复战斗时不再补播。
      if (cinematic && e.type === 'break') continue;
      e.at ??= f.sceneTime;
      if (e.target || e.type === 'heal') {
        e.pos = actor(e.target || e.u);
        e.angle = (Math.random() - 0.5) * 2.7;
        e.offset = ((fx.length * 37) % 86) - 43;
      }
      if (e.type === 'hit' && e.kind === 'link') {
        const last = fx.find((x) => x.callout && e.at - x.at < 0.56);
        if (!last) e.callout = true;
      }
      if (e.type === 'hit' || e.type === 'break') {
        const heavy = e.type === 'break' || ['ult', 'pet', 'storm', 'awakening'].includes(e.kind);
        if ((heavy && f.sceneTime > lastSound) || f.sceneTime - lastSound > 0.12) {
          battleSound(heavy, e.type === 'break' || e.crit);
          lastSound = f.sceneTime;
        }
        if (!reduced && e.kind !== 'burn' && !e.pos.armored) {
          shake = Math.max(shake, heavy ? 6 : e.crit ? 3 : 1);
        }
      }
      if (e.type === 'cast' || e.type === 'summon') {
        zoom = reduced ? 0 : 0.034;
        battleSound(false, e.id === 4 || e.id === 1);
      }

      if (e.type === 'hit' && e.kind === 'awakening' && !reduced) {
        shake = 5;
        zoom = 0.04;
      }
      fx.push(e);
    }
    f.events.length = 0;
  }
  function draw(dt) {
    const cinematic = !!f.awake;
    const spirit = f.awake?.cast.slot === 3;
    const red = cinematic && lotusPlaying(f);
    handle(cinematic);
    if (cinematic) shake = zoom = 0;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 400, height);
    ctx.lineJoin = 'round';
    ctx.save();
    ctx.translate(
      (Math.random() - 0.5) * shake - 200 * zoom,
      (Math.random() - 0.5) * shake - height * 0.72 * zoom,
    );
    ctx.scale(1 + zoom, 1 + zoom);
    shake = Math.max(0, shake - dt * 32);
    zoom = Math.max(0, zoom - dt * 0.15);
    if (!reduced)
      for (let j = 0; j < 16; j++) {
        const x = ((j * 171 + f.sceneTime * (19 + j)) % 440) - 20,
          y = height * (0.22 + ((j * 0.323 + 0.066 * f.sceneTime) % 0.75));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(j + f.sceneTime * 2);
        ellipse(0, 0, 4, 1.65, j % 3 ? pigment.red : pigment.amber);
        ctx.restore();
      }
    // 同排贴身劈锤时按落脚深度绘制，踏入时的离地高度不应把锤头排到敌人身后。
    const depth = (p) => p.u.id === 2 && p.clip === 'attack' && p.u.action.basic === 'close'
      ? p.y + p.air + 0.01 : p.y;
    const actors = [...f.units, ...f.enemies]
      .map(actor)
      .map(transition)
      .sort((a, b) => depth(a) - depth(b));
    fx = fx.filter((e) => effectTime(e) < (e.cast ? skillTiming(e.id).duration : 1));
    // 通灵兽只有召唤时才在场。只画本次契约、静止的双方和命中反馈，不带入冻结的普攻刀光。
    if (spirit) {
      drawSpiritAwakening(ctx, f.awake, actors, { height, reduced, fighter, label, sceneHits, healing });
      ctx.restore();
      return;
    }
    // 焰雨阵随施法采样一次。用原始站位定行高，敌人突进、击退、倒地都不会带走火阵。
    const rain = !cinematic && fx.find((e) => e.type === 'cast' && e.id === 0 &&
      e.cast.target && (!f.outro || e.cast.hitOffset != null));
    const rainAge = rain && effectTime(rain) - emberTiming.hit;
    const area = rain && { x: 290, y: spot(rain.cast.target).y, width: 212, size: Math.min(1, height / 500) };
    // 普通技能按转盘依次出手，横幅最后一段可预演觉醒入场。
    const summon = !cinematic && fx.find((e) => e.type === 'summon' && spiritShows[e.id] &&
      (!f.outro || e.cast.hitOffset != null));
    const cast = summon?.cast;
    const entry = !cast && !cinematic && spiritArrival(f);
    const scene = spiritAtlas.naturalWidth && (entry
      ? spiritStage(ctx, beasts.get(entry.id), { ...entry, h: height, reduced })
      : cast && spiritShows[cast.id] && spiritStage(ctx, beasts.get(cast.id), {
          id: cast.id, big: false, t: effectTime(summon), h: height, reduced,
          stay: f.spin?.icons[f.spin.index] === 3 && !f.outro,
          rowY: cast.id !== 10 && cast.target ? spot(cast.target).y : null,
          foes: castFoes(cast, actors), allies: actors.filter((p) => !p.u.enemy && p.u.hp),
        }));
    if (scene) scene.back();
    const targets = [];
    // 首领常驻画面最右端。切镜期间将全队取景一起左移，给受击后仰留出空间。
    // 只改当帧的绘制坐标，保留战斗距离和姿势混合用的历史坐标。
    const boss = cinematic && !reduced && actors.find((p) => p.boss && (p.u.hp || sceneHits.has(p.u)));
    // 赤影保留火莲的局部时钟，其他忍者按各自的收势时间还原站位。
    const timing = cinematic && awakeningTiming(f.awake.cast.id);
    const age = red ? lotusImpactAge(f.awake.elapsed) : cinematic ? f.awake.elapsed - timing.hit : 0;
    const remaining = red ? AWAKEN_DURATION - AWAKEN_HIT - age : cinematic ? timing.duration - f.awake.elapsed : 0;
    const pan = boss ? Math.max(0, boss.x - 246) * easePhase(remaining, .04, .36) : 0;
    // 按脚底深度插入整行火阵，让前一层未命中的敌人自然遮住后方火浪。
    const rowY = area?.y ?? scene?.rowY;
    let pendingLine = area ? () => vfx.rainLine(area, rainAge, reduced) : scene?.rowY != null && scene.row;
    for (const p of actors) {
      if (pendingLine && p.y > rowY + 0.04 * height) {
        pendingLine();
        pendingLine = null;
      }
      if (cinematic && (f.awake.elapsed > 0.25 || (!red && reduced))) {
        // 让真实敌人站在暗幕前，保留已经被这一刀击倒的目标。演出时不在原地重复绘制施法者。
        p.x -= pan;
        if (p.u === f.awake.cast.u) p.opacity *= 1 - easePhase(remaining, .02, .25);
        if (p.u.enemy && (p.u.hp || sceneHits.has(p.u))) {
          const event = sceneHits.get(p.u);
          targets.push({
            x: p.x, y: p.y - 50 * p.size, size: p.size, armored: p.armored,
            amount: event?.amount, crit: event?.crit, paint: (_, silhouette, age) => {
              // 时停时独立采样受击并回到冻结姿势，不能推进真实动作、打断蓄力或提前派发攻击。
              if (p.armored || red || reduced || !event || !(age >= 0 && age < .28)) return fighter(p,silhouette);
              const weight = 1 - easePhase(age,0,.04) + easePhase(age,.18,.28);
              fighter({...p,clip:'hurt',t:age,blend:{clip:p.clip,t:p.t,weight}},silhouette);
            },
          });
          continue;
        }
      }
      fighter(p);
    }
    if (pendingLine) pendingLine();
    if (f.transition) {
      ctx.restore();
      return;
    }
    // Keep the cutting edge visible even when the target occupies a nearer lane.
    for (const p of actors) {
      if (p.clip !== 'attack' || p.u.enemy || p.u.action.basic === 'fan' || p.hand?.c === undefined) continue;
      const action = p.u.action;
      vfx.meleeSweep(p, f.time + recovery(action) - action.hit, reduced);
    }
    if (scene) scene.front();
    for (const e of fx) if (!e.amount) effect(e, actors);
    if (!cinematic && f.phase === 'battle') drawHealthBars(actors);
    for (const e of fx) if (e.amount) effect(e, actors);
    ctx.restore();
    // 在镜头震动和角色缩放之外合成，开场与收势透出原站位。伤害只由战斗时钟结算。
    if (red) lotusScene(ctx, puppets.get(0), f.awake.elapsed, 400, height, reduced, undefined, { targets });
    else if (cinematic) {
      const { cast, elapsed } = f.awake;
      clanScene(ctx, battleAtlas, puppets.get(cast.id), cast.id, elapsed, 400, height, reduced, undefined, {
        targets,
        // 花流折返时取同一帧的真实姿态，施法者在队友之间落回自己的位置。
        allies: actors.filter(p => !p.u.enemy && p.u.hp).map(p => ({
          x: p.x, y: p.y - 48 * p.size, floor: p.y, size: p.size, caster: p.u === cast.u,
          paint: () => fighter({ ...p, opacity: 1 }),
        })),
      });
    }
    if (healing.size) {
      ctx.save();
      ctx.globalAlpha = 1-easePhase(age,.4,.66);
      for (const [u,n] of healing) {
        const p = spot(u);
        const lift = f.awake?.cast.id === 1 ? 21 * p.size : 0;
        label('+'+n,p.x,p.y-95*p.size-lift-(reduced?0:24*age),19,pigment.jade);
      }
      ctx.restore();
    }
  }
  return { draw, stop: () => observer.disconnect() };
}
