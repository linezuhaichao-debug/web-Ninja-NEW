'use strict';
const contractRealms = createContractRealms('assets/contract-vistas.webp');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** 独立审片页。只读图集与骨架，不启动战斗或读取玩家存档。 */
(async function preview() {
  const get = (selector) => document.querySelector(selector);
  const notes = {
    0: '普攻烈火斩压刀前劈，焰雨阵跃起落掌，唤出火焰苦无刺入敌阵。红莲一闪腾空探掌，穿过敌阵，停刀后斩痕齐发。',
    1: '雪樱合眼点水，展扇起舞，掌心开出一朵樱花。睁眼时以扇接花，花风托起敌人，回流治疗全队。',
    2: '不动阵双手压锤立起岩阵。山河崩先沉腰锁柄，蹬地收膝把锤头举过盔角，俯身砸地。方钉压住地面，金色裂隙冲入敌阵，三道岩脊先后破土。',
    3: '短镰后收，左手放出毒蝶。觉醒时化蝶穿阵，折返回勾留下交叉刃痕，合翼时引爆。',
    4: '举刃落雷。觉醒时三声鼓响，抬剑接雷，沉肩俯冲。剑尖贯穿敌阵，回雷随后落下。',
    5: '金扇引镜。觉醒时三面镜子依次映出敌人，镜光折回掌心，推掌时镜面碎裂，金光横扫敌阵。',
    7: '太鼓狸抱鼓跃入，单槌击出一行火浪。觉醒时双槌合击，背后五面祭鼓依次应声，焰轮覆盖三路。',
    8: '稻荷狐从左侧跃入，落爪后出招。狐火沿一行掠过，三束焰尾翻起。九尾流火在敌方三路同时引燃焰阵。展开下方的部件检查可查看骨骼。',
    9: '雪狛跃入，举珠压爪，冰棱沿一行破土。觉醒时肩甲张开，狛神双掌先后压下，三路冰峰合围。',
    10: '蛙仙双指合印，灵雨在我方脚下催开莲花。觉醒时乘莲台，托起玉瓢翻腕洒水，治疗全队并以潮水覆盖敌方。',
    11: '镰鼬贴地掠入，近镰上挑、远镰下切，金风扫过整行。觉醒时风鼬追身掠出，双刃交剪卷起三路红枫。',
    12: '面具兵持短刃贴身突刺，只用单体普攻。',
  };
  const clips = {
    reel: '连播',
    compare: '对照',
    portrait: '立绘',
    idle: '待机',
    walk: '走',
    run: '跑',
    attack: '普攻',
    skill: '技能',
    awaken: '觉醒',
    hurt: '受击',
    break: '破防',
    down: '死亡',
    win: '胜利',
  };
  const roster = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 6, 23];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const images = {};
  await Promise.all(
    Object.entries({
      ...portraitSheets,
      human: 'assets/duel.png',
      beast: 'assets/beasts.png',
      bridge: 'assets/pass.png',
    }).map(async ([key, src]) => {
      images[key] = Object.assign(new Image(), { src });
      await images[key].decode();
    }),
  );
  await Promise.all([
    clanRealms.decode(),
    emberRain.image.decode(),
    contractArt.image.decode(),
    contractRealms.image.decode(),
    inariFire.image.decode(),
    inariShow.gate.decode(),
    lotusInk.image.decode(),
    lotusEdge.image.decode(),
    lotusMoon.decode(),
  ]);
  const example = lotusExample(images.human, images.bridge);
  const inspector = inspectParts(images, paint);
  // Wiki 的人形模板直达双招对照，原有 #akakage 连播和 #lotus 觉醒入口保留。
  const entrances = { '#sakura': 1, '#iwazo': 2, '#yedie': 3, '#leiya': 4, '#kongshan': 5,
    '#taiko': 7, '#inari': 8, '#komainu': 9, '#kaeru': 10, '#kamaitachi': 11 };
  let id = entrances[location.hash] ?? 0,
    mode = location.hash === '#lotus' ? 'awaken' : location.hash === '#akakage' ? 'reel' : 'compare',
    playing = !reduced,
    progress = 0,
    rate = 1,
    frames = [];
  /** @param {string} box 选择器 @param {object} options 按键与文字 @param {Function} choose 选择回调 */
  function buttons(box, options, choose) {
    for (const [key, label] of Object.entries(options)) {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.dataset.key = key;
      btn.onclick = () => {
        choose(key);
        show();
      };
      get(box).append(btn);
    }
  }
  for (const key of roster)
    buttons('nav', { [key]: key === 12 ? '面具兵' : names[key] }, (value) => (id = Number(value)));
  buttons('#clips', clips, (value) => (mode = value));
  // 人形共用赤影的步态时间。
  const gaitNames = { walk: '慢跑', run: '疾跑' };
  const clipName = (key) => gaitNames[key] || clips[key];
  /** @param {string} clip 动作名 @returns {object} 时长、命中点与指定秒数的绘制函数 */
  function plate(clip) {
    const monster = id === 12 || !!bossTraits[id],
      beast = id >= 7 && id <= 11;
    const fig = document.createElement('figure'),
      canvas = document.createElement('canvas');
    if (mode !== 'compare') fig.className = 'solo';
    const label = document.createElement('figcaption');
    const cast = clip === 'awaken' || clip === 'skill';
    const move = monster ? bossTraits[id]?.move : finisher(id);
    label.textContent =
      id === 0 && clip === 'attack'
        ? '普攻 · 烈火斩'
        : clipName(clip) + (cast ? ' · ' + (clip === 'awaken' ? move : monster ? move : slotSkill(id)) : '');
    fig.append(canvas, label);
    get('#plates').append(fig);
    if (clip === 'reel') {
      label.remove();
      fig.classList.add('reel');
      return swordsmanReel(canvas, images.human, reduced, example);
    }
    if (clip === 'portrait') {
      const rig = portraitRig(id);
      const draw = animateFigure(canvas, id, images[rig.skins[0].attachments.figure.figure.path]);
      return { duration: beast ? 3.2 : 3.8, draw: (t) => draw(t, 10) };
    }
    const rig = beast ? spiritRig(id, clip) : combatRig(id, clip);
    const player = createPuppet(id, images[beast ? 'beast' : 'human'], true);
    const anim = rig.animations[clip];
    // 忍者觉醒按战场镜头设定进度尺，命中键指向实际跳字的帧。
    const lotus = id === 0 && clip === 'awaken';
    const cinematic = id < 6 && clip === 'awaken';
    const duration = cinematic
      ? awakeningTiming(id).duration
      : Math.max(...Object.values(anim.bones).flatMap((b) => Object.values(b).map((k) => k.at(-1).time)));
    const hit = cinematic ? awakeningTiming(id).hit : anim.events?.[0].time;
    canvas.width = 780;
    canvas.height = 624;
    const c = canvas.getContext('2d');
    if (spiritShows[id] && cast) {
      fig.classList.add('summon');
      const draw = previewSpirit(c, { id, clip, rig, images, player, inspector, reduced });
      return { duration, hit, draw, lead: spiritShows[id].lead || 0 };
    }
    const fx = inkEffects(c);
    return {
      duration,
      hit,
      draw(t) {
        c.resetTransform();
        c.clearRect(0, 0, 780, 624);
        if (lotus) return lotusScene(c, player, t, 780, 624, reduced, inspector.hidden, example(624 / 780));
        if (clip === 'awaken' && !beast)
          return clanScene(
            c,
            images.human,
            player,
            id,
            t,
            780,
            624,
            reduced,
            inspector.hidden,
            example(624 / 780, id),
          );
        const strike = !beast && (clip === 'attack' || clip === 'skill');
        const zoom =
          id !== 0
            ? strike
              ? clip === 'skill'
                ? 2.23
                : 2.79
              : 3.1
            : clip === 'skill'
              ? 2.51
              : strike
                ? 2.84
                : 3.36;
        // 单独看赤影慢跑时，镜头跟随角色。每步经过三格，暂停、拖动和循环都按落脚时刻定位。
        if (clip === 'walk') {
          const { speed, period } = swordsmanGait.walk;
          const pitch = (speed * period * zoom) / 6;
          const travel = reduced ? 0 : speed * t * zoom;
          c.fillStyle = pigment.slate;
          c.fillRect(0, 535, canvas.width, 2);
          for (let x = -(travel % pitch); x < canvas.width; x += pitch) c.fillRect(x, 537, 3, 10);
        }
        c.translate(390 - (strike ? 130 : beast ? 18 : 38), 535);
        c.scale(zoom, zoom);
        const world = player(c, clip, t, undefined, inspector.hidden, reduced);
        if (id === 0 && strike) redCombatPreview(fx, world, clip, t, reduced);
        else if (strike && !monster) {
          const from = { x: 0, y: 0, size: 1, u: { id }, hand: world.edge, t: t / 0.66 };
          if (clip === 'skill') {
            clanField(
              c,
              images.human,
              id,
              from,
              { x: id === 1 ? 26 : 120, y: 0, width: 168, size: 0.84 },
              t - hit,
              reduced,
            );
          } else {
            if (id !== 1 && id !== 5) fx.meleeSweep(from, t - hit, reduced);
            else clanFan(c, images.human, id, world.edge, { x: 125, y: -48 }, t - hit);
            clanTouch(c, images.human, id, id === 1 || id === 5 ? 125 : 91, -48, t - hit, reduced);
          }
        }
      },
    };
  }
  function show() {
    const monster = id === 12 || !!bossTraits[id];
    const beast = id >= 7 && id <= 11;
    const available = (key) =>
      (id === 0 || key !== 'reel') &&
      (!monster || !['portrait', 'awaken', 'win'].includes(key)) &&
      (id !== 12 || !['skill', 'compare'].includes(key)) &&
      (!beast || ['portrait', 'compare', 'skill', 'awaken'].includes(key));
    if (!available(mode)) mode = id === 12 ? 'attack' : 'compare';
    get('h2').textContent = id === 12 ? '面具兵' : names[id];
    get('p').textContent = notes[id] || bossTraits[id].hint;
    get('#board').href =
      'design/moonrise/' +
      (monster ? 'raid' : id < 3 ? 'guard' : id < 6 ? 'veil' : id < 10 ? 'shrine' : 'swamp') +
      '.png';
    if (id > 0 && id < 6) get('#board').href = 'design/moonrise/five-forms.png';
    if (id === 0) get('#board').href = 'design/moonrise/akakage.png';
    if (beast) get('#board').href = id === 8 ? 'design/moonrise/inari.png' : 'design/moonrise/parts/' + id + '-contract.png';
    get('#json').href = 'spine/' + (mode === 'portrait' ? '' : 'combat-') + id + '.json';
    get('#json').textContent = mode === 'portrait' ? '立绘 JSON ↗' : beast ? '技能 JSON ↗' : '常态 JSON ↗';
    get('#json').hidden = mode === 'awaken';
    if (monster) get('#awakeJson').removeAttribute('href');
    else get('#awakeJson').href = 'spine/awaken-' + id + '.json';
    get('#awakeJson').hidden = monster || !['compare', 'awaken', 'reel'].includes(mode);
    get('#sakuraDuel').hidden = id > 1 || get('#awakeJson').hidden;
    get('#iwazoDuel').hidden = id !== 2 || get('#awakeJson').hidden;
    get('#finishes').hidden = id < 1 || id > 5 || get('#awakeJson').hidden;
    get('#plates').replaceChildren();
    frames = (mode === 'compare' ? (monster ? ['attack', 'skill'] : ['skill', 'awaken']) : [mode]).map(plate);
    inspector.select(id, mode);
    for (const btn of document.querySelectorAll('[data-key]')) {
      if (gaitNames[btn.dataset.key]) btn.textContent = clipName(btn.dataset.key);
      const unavailable = btn.parentNode.id === 'clips' && !available(btn.dataset.key);
      btn.disabled = btn.hidden = unavailable;
      btn.setAttribute('aria-pressed', String([String(id), mode].includes(btn.dataset.key)));
    }
    const { duration, hit, lead = 0 } = frames.at(-1);
    get('#info').textContent =
      mode === 'reel'
        ? '赤影连播　／　命中帧定位红莲一闪'
        : mode === 'compare'
          ? '命中对齐　' + frames[0].hit + ' 秒 ／ ' + hit + ' 秒'
          : duration.toFixed(2) + ' 秒' + (hit ? '　命中 ' + hit + ' 秒' : '');
    get('#hit').disabled = !hit;
    if (lead) get('#info').textContent += '　入场 ' + lead + ' 秒';
    progress = playing ? 0 : mode === 'reel' ? 1 / duration : hit ? (hit + lead) / (duration + lead) : .5;
    paint();
  }
  /** @returns {number} 进度条含入场。出招时钟以落定为零，保留原命中秒数。 */
  function span() {
    const ref = frames.at(-1);
    return ref.duration + (ref.lead || 0);
  }
  /** 对照模式先同步入场，再分别映射蓄力和收势，使两套真实轨道在同一拍命中。 */
  function paint() {
    const ref = frames.at(-1);
    const t = progress * span() - (ref.lead || 0);
    for (const frame of frames) {
      const local =
        frame === ref || t <= 0
          ? t
          : t <= ref.hit
            ? (frame.hit * t) / ref.hit
            : frame.hit + ((frame.duration - frame.hit) * (t - ref.hit)) / (ref.duration - ref.hit);
      frame.draw(local);
    }
    get('#time').textContent = (t < -.0005 ? '入场 ' + (-t).toFixed(3) : Math.max(0, t).toFixed(3)) + ' 秒';
    get('input').value = progress * 1000;
    get('#toggle').textContent = playing ? '暂停' : '播放';
  }
  get('#toggle').onclick = () => {
    playing = !playing;
    paint();
  };
  // 暂停并沿时间轴前后移动 1/60 秒。对照模式以觉醒的命中点对齐普通技能。
  for (const [selector, delta] of [
    ['#back', -1],
    ['#forward', 1],
  ]) {
    get(selector).onclick = () => {
      playing = false;
      progress = clamp01(progress + delta / (60 * span()));
      paint();
    };
  }
  get('#hit').onclick = () => {
    playing = false;
    const f = frames.at(-1);
    progress = (f.hit + (f.lead || 0)) / span();
    paint();
  };
  get('#speed').onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1;
    get('#speed').textContent = rate + '×';
  };
  get('input').oninput = (e) => {
    playing = false;
    progress = Number(e.target.value) / 1000;
    paint();
  };
  show();
  let last = performance.now();
  function tick(now) {
    if (playing) {
      progress = (progress + (Math.min(64, now - last) * 0.001 * rate) / span()) % 1;
      paint();
    }
    last = now;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
