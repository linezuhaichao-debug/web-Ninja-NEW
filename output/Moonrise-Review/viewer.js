'use strict';
// 顺序与 10-match 一致。
const screens = {
  '01': '召集主页', '02L': '忍者图鉴', '02C': '通灵兽图鉴', '02R': '忍具背包',
  '03L': '忍者详情', '03C': '升级', '03R': '进阶', '04L': '通灵兽详情', '04C': '通灵兽进阶', '04R': '未获得',
  '05L': '忍具装配', '05C': '武器选择', '05R': '确认转移', '06L': '养成道具', '06C': '忍具养成', '06R': '确认升星',
  '07L': '关卡列表', '07C': '出战小队', '07R': '调整阵容',
  '08L': '波次入场', '08C': '连击与预警', '08R': '三连觉醒',
  '09L': '战斗暂停', '09C': '战斗说明', '09R': '本局秘卷',
  '10L': '秘卷三选一', '10C': '禁术现世', '10R': '尚未习得秘卷',
  '11L': '战斗胜利', '11R': '战斗败北',
  '12L': '召集命中', '12C': '未连线', '12R': '转盘记录', '13L': '转盘概率说明', '13C': '每日补给', '13R': '任务奖励',
  '14L': '载入', '14C': '个人资料', '14R': '游戏设置', '15L': '铜钱', '15C': '红玉', '15R': '抽卡券',
  '16L': '选择通灵兽', '16C': '赤影全屏立绘', '16R': '灵狐全屏立绘', '17L': '缺券提示', '17C': '选择护具', '17R': '强化成功与满级',
};
const groups = { '01': '召集与收藏', '03L': '角色养成', '05L': '忍具与背包', '07L': '关卡与阵容', '08L': '战斗与秘卷', '11L': '战报', '12L': '开奖与补给', '14L': '资料与资源', '16L': '选兽、立绘与反馈' };
const notes = {
  '01': '九格、倍率和扣券数均可操作。红点根据当前存档亮起。',
  '02L': '左上角显示忍者等级，底部八颗星表示进阶进度。点头像查看名字和详情。',
  '02C': '通灵兽和忍者共用八颗星，每阶点亮一颗。锁定时保留品质框，点头像查看详情。',
  '02R': '框色表示品质，亮星表示升星进度，右上角显示强化等级。装备中和闲置两层可分别横滑翻页。',
  '03L': '忍者和通灵兽共用返回、放大图标和纸底技能卡，技能图标尺寸相同。',
  '04L': '顶部只保留返回和放大按钮。实机沿用稻荷狐的名字、技能和出战状态。',
  '04C': '阶级、威力及所需材料来自游戏的进阶公式。',
  '04R': '手册用炎虎演示未获得状态，实机展示存档中尚未获得的太鼓狸。',
  '05C': '右侧上方是养成，下方是换装操作。强化等级显示在忍具图标右上角，属性旁显示替换后的增减。',
  '06L': '修行卷轴、强化石和碎片统一显示名称和持有数量，点按材料不会离开背包。',
  '06C': '「强化」和「升星」分别显示所需材料。强化消耗强化石和铜钱，升星消耗闲置同名忍具。',
  '06R': '升星只消耗一件闲置同名忍具，默认选择低星、低强化的副本。',
  '07L': '临时存档已通过第一关。勾、箭头和锁分别标记已通关、可挑战和未解锁。',
  '07C': '实机读取小队战力与本关奖励。点首领图看招式与弱点，点队员调整出战。',
  '07R': '出战签表示已保存阵容，勾表示预选。点底部按钮确认换位或替补。',
  '08L': '战场使用实机骨骼动画。三路站位、脚下投影和技能落点以桥面为基准。',
  '08C': '只统计全队普攻连击。红色预警跟随敌人的目标路线，金色指针标记当前招式。',
  '08R': '示例固定转出三次赤影。觉醒招式名取自当前战斗，赤影使用红莲一闪。',
  '09L': '头像和生命值来自当前队伍。点开队员可查看技能和觉醒效果。',
  '09C': '图解随队伍和首领变化，向下滑动可查阅所有规则。',
  '09R': '已习得列表显示本局进度，转运和回轮会随战斗状态更新。',
  '10L': '点下方已习得可查本局秘卷。返回后原有选项不变。',
  '10C': '第三波结束后可选禁术。克制当前首领的秘卷会显示标记。',
  '10R': '点击查克拉条右侧的「秘卷」查看本局秘卷。按钮上的数字表示已习得的数量。',
  '11L': '每次胜利获得铜钱、修行卷轴和强化石。首通另得 6 张抽卡券。',
  '11R': '首领波显示剩余生命，普通波显示剩余敌人数。',
  '16L': '已签约的通灵兽排在前面。可下滑查看第五只，确认后才会保存。',
  '12L': '使用手册的交叉双线记录。每条线抽五次，继续下滑可查看下一组。',
  '12C': '使用手册同一组未连线盘面。扣券数量和抽取次数取自实际记录。',
  '12R': '使用手册的 60 条转盘记录，点开任一记录可回看当次结果。',
  '13L': '点玩法图解查看连线和倍率示例，下滑查看三个奖池的逐项概率。',
  '13C': '任务奖励保持蓝色。可领任务奖励时亮起红点，只有已领取的补给按钮变灰。',
  '13R': '实机按游戏的任务判定显示进度和可领取状态。',
  '14L': '截图时保留启动层。实际游戏在加载完成后立即进入主页。',
  '14C': '等级和战力由当前存档计算。',
  '15C': '点「充值」可直接增加 1,000 红玉，余额保存在本地。兑换抽卡券请点顶栏的抽卡券。',
  '15R': '每张券消耗 100 红玉。可直接输入张数，点「最大」按当前余额计算，点「兑换」后到账。',
  '16C': '赤影使用全身原画。游戏中轻触全屏原画可切换动态收藏。',
  '16R': '稻荷狐使用灵狐全身原画。游戏中轻触全屏原画可切换动态收藏。',
  '17L': '实机使用零券存档，触发缺券提示时不会扣券。',
  '17C': '护具与武器使用同一套布局。图标右上角是强化等级，底部是星级。',
  '17R': '强化到 +12 后不能继续强化，仍可独立升星。',
};
const $ = sel => document.querySelector(sel);
const ids = Object.keys(screens);
let width = 390;
let current;
for (const [id, title] of Object.entries(screens)) {
  if (groups[id]) $('#list').insertAdjacentHTML('beforeend', `<h3>${groups[id]}</h3>`);
  $('#list').insertAdjacentHTML('beforeend', `<a href="#${id}" id="page${id}"><span>${id}</span>${title}</a>`);
  $('#menu').add(new Option(id + ' · ' + title, id));
}

/** @param {string} mode 并排、三图或滑动分割。@returns {void} */
function changeMode(mode) {
  document.body.dataset.mode = mode;
  for (const btn of document.querySelectorAll('button[data-mode]'))
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
  $('#after b').textContent = mode === 'wipe' ? '左侧手册  ·  右侧实机' : '实机';
}

/** @param {number} step 相对当前页的步数。@returns {void} 到达首尾时循环翻页。 */
function stepPage(step) {
  location.hash = ids[(ids.indexOf(current) + ids.length + step) % ids.length];
}

/** 从本地截图切换画面，页面刷新时保留手册编号。@returns {void} */
function render() {
  const id = location.hash.slice(1);
  current = ids.includes(id) ? id : '02R';
  const button = $('#page' + current);
  $('#list [aria-current]')?.removeAttribute('aria-current');
  button.setAttribute('aria-current', 'page');
  button.scrollIntoView({ block: 'nearest' });
  $('#menu').value = current;
  $('#heading').textContent = current + '  ·  ' + screens[current];
  $('#counter').textContent = (ids.indexOf(current) + 1) + ' / ' + ids.length;
  $('#note').textContent = notes[current] || '实机使用隔离的游戏存档。属性、数量和可操作提示随进度变化。';
  $('#manual').href = '../../design/ui-review/10-match/index.html?' + width + '#' + current;
  $('#stage').style.setProperty('--ratio', width / (width === 390 ? 844 : 640));
  $('#stage').style.setProperty('--screen', width + 'px');
  const file = width + '/' + current;
  const reference = '../../design/ui-review/10-match/Proof/' + file + '.png';
  const urls = { reference, before: 'before/' + file + '.webp', after: 'game/' + file + '.webp' };
  /** @param {string} href 本地截图路径。@param {string} label 当前画面的补充对照说明。@returns {void} */
  const addLink = (href, label) => {
    const extra = document.createElement('a');
    extra.href = href;
    extra.target = '_blank';
    extra.rel = 'noopener';
    extra.textContent = label + ' ↗';
    $('#note').append(' ', extra);
  };
  if (current === '13L' || current === '13C')
    addLink('game/' + file + '-extra.jpg', current === '13L' ? '查看玩法图解' : '查看领取后红点');
  if (['02R', '05C', '13L', '17C'].includes(current))
    addLink('../Moonrise-Quality.jpg', '对照三处品质框');
  if (['02L', '02C', '03C', '03R', '04C', '06L', '07C', '07R', '11L', '12L', '12R', '13L', '16L'].includes(current))
    addLink('../Moonrise-Portraits.jpg', '逐件对照角色与材料');
  for (const [key, url] of Object.entries(urls)) {
    $('#' + key + ' img').src = url;
    $('#' + key + ' a').href = url;
  }
  $('#blend').src = reference;
  for (const btn of document.querySelectorAll('[data-width]'))
    btn.setAttribute('aria-pressed', String(+btn.dataset.width === width));
}
$('#menu').onchange = e => location.hash = e.target.value;
$('#split').oninput = e => $('#stage').style.setProperty('--split', e.target.value + '%');
$('#prev').onclick = () => stepPage(-1);
$('#next').onclick = () => stepPage(1);
for (const btn of document.querySelectorAll('[data-width]'))
  btn.onclick = () => { width = +btn.dataset.width; render(); };
for (const btn of document.querySelectorAll('button[data-mode]'))
  btn.onclick = () => changeMode(btn.dataset.mode);
window.onhashchange = render;
window.onkeydown = e => {
  if (e.target.matches('input,select') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') stepPage(e.key === 'ArrowLeft' ? -1 : 1);
};
changeMode('pair');
render();
