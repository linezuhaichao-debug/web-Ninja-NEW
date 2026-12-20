'use strict';
const poses = ['start', 'skill', 'awaken'];
const poseLabels = ['起手', '技能', '觉醒'];
const entrances = ['', '#sakura', '#iwazo', '#yedie', '#leiya', '#kongshan', '',
  '#taiko', '#inari', '#komainu', '#kaeru', '#kamaitachi'];

/** @param {object} role 模板角色。@returns {string} 可搜索的文字，角色名优先于其他说明。 */
function roleText(role) {
  return [role.name, role.type, role.cut, role.bind, role.check, ...role.pose,
    ...role.moves.map(move => move.name), ...role.parts.map(([, label]) => label)].join(' ');
}

/**
 * @param {object} frame 独立骨架采样时同一裁框内的关节与父骨索引。
 * @returns {string} 与原图同比缩放的骨架图层。独立控制点不虚构父骨连线。
 */
function joints(frame) {
  const segments = [], marks = [];
  for (const [name, parent, x, y] of frame.joints) {
    if (parent >= 0) {
      const [, , px, py] = frame.joints[parent];
      segments.push(`M${px} ${py}L${x} ${y}`);
    }
    const r = Math.min(frame.width, frame.height) / 64;
    marks.push(`<circle cx="${x}" cy="${y}" r="${r}"><title>${escapeText(name)}</title></circle>`);
  }
  return `<svg aria-hidden="true" viewBox="0 0 ${frame.width} ${frame.height}">
    <path d="${segments.join('')}"/><path d="${segments.join('')}"/>${marks.join('')}</svg>`;
}

/**
 * @param {object} role 当前人物。@param {number} i 起手或两招之一。
 * @returns {string} 姿势、骨骼和插槽统计。采样时钟完全来自独立 JSON。
 */
function poseFigure(role, i) {
  const key = poses[i], frame = wikiPoses[role.id][key];
  const label = role.name + ' · ' + (role.moves[i - 1]?.name || '起手');
  const src = `wiki/poses/${role.id}-${key}.webp`;
  return `<figure data-still="${i}" ${i ? 'hidden' : ''}>
    <button class="thumbnail" data-image="${src}" aria-label="放大${label}">
      <img src="${src}" alt="${label}">${joints(frame)}</button>
    <figcaption><span>${frame.bones} 根骨骼　·　${frame.slots} 个插槽</span>
      <span>Spine ${i ? '命中' : '起手'} ${frame.time.toFixed(2)} 秒</span></figcaption></figure>`;
}

/** @param {object} role 当前人物。@param {number} i 姿势序号。@returns {string} 画面提示与游戏实秒。 */
function poseNote(role, i) {
  const move = role.moves[i - 1];
  return `<div class="poseNote" data-still="${i}" ${i ? 'hidden' : ''}>
    <strong>${move?.name || '起手姿势'}</strong>${move ?
      `<small>实战命中 ${move.hit.toFixed(2)} 秒　收招 ${move.duration.toFixed(2)} 秒</small>` : ''}
    <p>${role.pose[i]}</p></div>`;
}

/** @param {object} doc 模板索引。@param {object} role 当前人物。@returns {string} 可展开的制作顺序与导入资源。 */
function workflow(doc, role) {
  const beast = doc.id === 'fox';
  const steps = beast ? [
    '先按体型定站姿。四足参考稻荷狐，双手持物参考太鼓狸或蛙仙。先画清承重的脚，再画离地的脚。',
    '躯干挂到根骨，四肢分近远。把出力点设在前爪、槌头或刃尖上，挂点随部件运动。觉醒的非根骨名带 pose_ 前缀。',
    '技能与觉醒各用一份骨架。分别确认入场、命中和落地三帧，再到动作册看场景、范围特效及受击。',
  ] : [
    '先定侧身站姿和握点。以赤影为人形参考，长裙看雪樱，双手持重武器看岩藏。',
    '先画远侧手脚，再叠躯干和近侧手脚。肩、肘、腕分开，武器保留完整握柄。用脚底位置检查膝弯与重心。',
    '常态先查待机、慢跑、疾跑，再查普攻、技能、受击、破防、倒地和胜利。觉醒独立装配，另查特写与实战结算。',
  ];
  const file = (name, label) => `<a href="${name}" target="_blank" rel="noopener">${label} ↗</a>`;
  const atlas = beast ? 'beasts' : 'combat';
  return `<details><summary>新${beast ? '通灵兽' : '忍者'}怎么套用</summary><ol>
      ${steps.map(s => `<li>${s}</li>`).join('')}</ol></details>
    <details><summary>导入 Spine 3.8　·　${role.name}</summary>
    <p>在项目根目录运行 <code>node pack-moonrise.cjs</code>，解压 <code>output/Moonrise-Spine-3.8.zip</code>。
    保持 <code>spine/</code> 和 <code>assets/</code> 的相对位置，分别导入两份 JSON。原尺寸散件在 <code>originals/</code>。</p>
    <p>${beast ? '入场、场景与范围特效由战场绘制，独立骨架保留技能和觉醒动作。' :
    '觉醒文件里的 hit 是独立骨架的参考帧。实战有单独的镜头和结算时间，按右侧的实战命中时间核对。'}</p>
    <div class="rigLinks">
      ${file('spine/combat-' + role.id + '.json', beast ? '技能 JSON' : '常态 JSON')}
      ${file('spine/awaken-' + role.id + '.json', '觉醒 JSON')}
      ${file('spine/' + atlas + '.atlas', '区域表')}
      ${file('assets/' + (beast ? 'beasts' : 'duel') + '.png', '纹理图集')}
      <a href="#timing">实战时序表 →</a></div></details>`;
}

/** @param {object} doc 模板索引。@param {URLSearchParams} params 可收藏的角色编号及搜索命中。@returns {string} 单角色模板。 */
function spineReader(doc, params) {
  const term = params.get('find')?.toLowerCase();
  const match = term && (doc.roles.find(r => r.name === term) ||
    doc.roles.find(r => roleText(r).toLowerCase().includes(term)));
  const role = match || doc.roles.find(r => String(r.id) === params.get('role')) || doc.roles[0];
  const url = `#${doc.id}?role=${role.id}`;
  // 原始说明单独阅读。检索仅命中技术正文时，直接定位到原文，不让用户再找一遍。
  const summaryHit = term && (doc.title + ' ' + doc.summary).toLowerCase().includes(term);
  if (params.has('notes') || (term && !match && !summaryHit && doc.text.toLowerCase().includes(term)))
    return `<div class="reader"><div class="readerBar"><h1>${doc.title} · 制作记录</h1>
      <a href="${url}">返回图解</a><a target="_blank" rel="noopener" href="${doc.src}">原文件 ↗</a>
      </div>${markdown(doc)}</div>`;
  const alternate = library.get(doc.id === 'rigs' ? 'fox' : 'rigs');
  return `<article class="reader spine">
    <div class="readerBar"><h1>${doc.title}</h1><a href="#${alternate.id}">${alternate.title} →</a></div>
    <nav class="roleTabs" aria-label="选择${doc.id === 'fox' ? '通灵兽' : '忍者'}">
      ${doc.roles.map(r => `<a href="#${doc.id}?role=${r.id}" aria-current="${role === r ? 'page' : 'false'}">
        <i aria-hidden="true"><img src="assets/faces.png" alt="" style="left:${-100 * (r.id % 4)}%;top:${-100 * Math.floor(r.id / 4)}%"></i>${r.name}</a>`).join('')}
    </nav>
    <div class="model">
      <div class="rigStage">
        <div class="rigTools">
          ${poseLabels.map((label, i) => `<button data-pose="${i}" aria-pressed="${!i}">${label}</button>`).join('')}
          <label><input type="checkbox" id="bones">显示主骨骼</label>
        </div>
        ${poses.map((_, i) => poseFigure(role, i)).join('')}
      </div>
      <div class="rigGuide">
        <header><h2>${role.name}</h2><span>${role.type}</span>
          <a target="_blank" rel="noopener" href="Moonrise.html${entrances[role.id]}">逐帧看动作 ↗</a></header>
        <dl>${[['拆件', role.cut], ['绑定', role.bind], ['检查', role.check]].map(([label, text]) =>
          `<dt>${label}</dt><dd>${text}</dd>`).join('')}</dl>
        <div aria-live="polite">${poses.map((_, i) => poseNote(role, i)).join('')}</div>
      </div>
    </div>
    <div class="partTitle"><h2>分件原图</h2><a href="#parts">全部分件 →</a></div>
    <div class="partStrip">${role.parts.map(([file, label]) => `<figure>
      ${media('design/moonrise/parts/' + file + '.png', label)}<figcaption>${label}</figcaption></figure>`).join('')}</div>
    <div class="workflow">${workflow(doc, role)}
      <a href="${url}&notes=1">完整制作记录与导出命令 <span>→</span></a></div>
    </article>`;
}

/** @param {HTMLElement} button 姿势开关。@returns {void} 只切换当前画面与图注，保留焦点、骨骼开关和阅读位置。 */
function selectPose(button) {
  const root = button.closest('.spine');
  for (const el of root.querySelectorAll('[data-pose]')) el.setAttribute('aria-pressed', String(el === button));
  for (const el of root.querySelectorAll('[data-still]')) el.hidden = el.dataset.still !== button.dataset.pose;
}
