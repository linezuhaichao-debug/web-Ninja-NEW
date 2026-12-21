'use strict';
// 生成按栏目拆分的离线索引。file:// 无需服务器或跨目录 fetch，原画与互动页只存相对路径。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const catalog = require('./catalog.cjs');
const templates = require('./templates.cjs');
const dialogs = require('../../design/ui-kit/src/dialogs.cjs');
const root = path.resolve(__dirname, '../..');
const match = 'design/ui-review/10-match';
const read = file => fs.readFileSync(path.resolve(root, file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const readJson = file => JSON.parse(read(file));
const exists = file => fs.existsSync(path.join(root, file.split('#')[0]));
const seen = new Set();
const chapters = new Map(read('README.md').split(/^#{2,3} /m).slice(1).map(part =>
  [part.split('\n')[0].trim(), part.slice(part.indexOf('\n')).trim()]));

/**
 * @param {string} folder 项目内目录。@param {RegExp} filter 收录的文件名。
 * @returns {string[]} 原始相对路径，按文件名稳定排序。
 */
function files(folder, filter) {
  return fs.readdirSync(path.join(root, folder)).filter(name => filter.test(name)).sort()
    .map(name => (folder ? folder + '/' : '') + name);
}

/** @returns {void} 从清单和原图目录补充新素材，保留历史版本与现行版本的区别。 */
function collect() {
  const image = /\.(png|jpg|webp|svg)$/i;
  for (const [id, title, folder, filter = image] of [
    ['boards', '17 张界面联屏原画', 'design/ui-review/05-moonrise'],
    ['single', '48 屏单页母稿', match + '/Proof/Original'],
    ['characters', '角色、动作与特效原稿', 'design/moonrise'],
    ['human-realms', '忍者觉醒背景', 'design/moonrise/realms'],
    ['pet-realms', '通灵兽觉醒背景', 'design/moonrise/spirit-realms'],
    ['parts', '骨骼分件原稿', 'design/moonrise/parts'],
    ['world-images', '月轮川地图与物件', 'design/war-map/play/art'],
    ['ui-images', '网页界面切图', 'assets/ui'],
    ['source-paint', '界面拆件母稿', match + '/Source/Paint'],
    ['illustrations', '场景、角色与道具', 'design/ui-kit/Illustration'],
    ['atlases', '运行时图集与保留的旧贴图', 'assets'],
    ['proofs', '实机、动作与装配样片', 'output', /^(Moonrise-|spirit-casts).*\.(gif|png|mp4|jpg)$/],
    ['old-ui', '早期界面方案', 'design/ui-review'],
    ['old-material', '06 材质试装', 'design/ui-review/06-materials'],
    ['old-cast', '早期角色与五灵分镜', 'design'],
    ['old-shots', '旧版实机记录', '', /\.(jpg|mp4)$/],
    ['game-icon', '转个忍者 · 小游戏图标', 'output', /^wechat-avatar-144\.png$/],
    ['old-output', '历史样片与工坊预览', 'output', /^(?!Moonrise-|Moonlit-|spirit-casts|wechat-avatar-).*\.(png|mp4|jpg)$/],
  ]) {
    const items = files(folder, filter);
    if (!items.length) throw Error('空图集 ' + folder);
    catalog[id.startsWith('old-') ? 'history' : 'gallery'].push([id, title, '', '', items]);
  }
  for (const dir of ['07-summon', '08-moonrise', '09-refit']) {
    const base = 'design/ui-review/' + dir + '/';
    for (const [ext, name] of [['index.html', '试装'], ['README.md', '设计说明'], ['Unity.md', '接入说明']]) {
      if (exists(base + ext)) catalog.history.push([dir + '-' + ext.split('.')[0], dir + ' · ' + name, base + ext]);
    }
  }
  // 保留尺寸表和验收表的原格式。原文件可用表格工具继续筛选与测量。
  const sheets = [
    ['Unity 尺寸评审', 'design/ui-spec', /\.csv$|^tokens\.json$/],
    ['界面组件', 'design/ui-kit/Manifest', /\.csv$/],
    ['界面试装', match, /\.csv$/],
    ['切图与热区验收', match + '/Proof', /\.csv$/],
    ['组件验收', 'design/ui-kit/Proof', /\.csv$/],
  ];
  const references = sheets.map(([name, folder, filter]) => '## ' + name + '\n\n' +
    files(folder, filter).map(file => {
      const label = file.endsWith('.csv') ? read(file).split('\n')[0].replaceAll('"', '').replaceAll(',', '、') : '尺寸与样式参数';
      return '- [' + path.basename(file) + '](' + file + ')　' + label;
    }).join('\n')).join('\n\n');
  catalog.art.push(['resources', '设计参数与资源清单', '', '点击文件名打开原始数据。旧图集规格仅用于对应版本。', references]);
  const { screens: labels, notes } = require('../../output/Moonrise-Review/screens.js');
  const layout = readJson(match + '/Source/notes.json');
  catalog.interface.splice(1, 0, ['screens', '逐屏设计索引', '', '按名称或编号定位原稿、分层试装和实机', Object.keys(labels)
    .map(key => ({ key, name: labels[key], note: notes[key] || layout[key], image: match + '/Proof/Original/' + key + '.png' }))]);

  // 只执行本仓库的纯数据和规则模块，避免手抄技能与卷印效果后再次过期。
  const config = vm.runInNewContext(read('game.js') + '\n' + read('battle.js') + '\n' + read('ui/abilities.js') +
    '\n;({scrollBook, names, slotSkill, finisher, skillTiming, awakeningTiming, characters:ids.slice(0,2).flat().map(id=>[names[id],slotSkill(id),abilityEffect(id,false),finisher(id),abilityEffect(id,true)])})');
  // 独立骨架按 JSON 的 hit 取样，实战时钟按角色从游戏读取，二者不能混用。
  for (const roles of Object.values(templates)) {
    for (const role of roles) {
      const id = role.id;
      role.name = config.names[id];
      role.moves = [
        { name: config.slotSkill(id), ...config.skillTiming(id) },
        { name: config.finisher(id), ...config.awakeningTiming(id) },
      ];
      for (const [file] of role.parts)
        if (!exists('design/moonrise/parts/' + file + '.png')) throw Error('缺少分件 ' + file);
    }
  }
  catalog.gameplay.push(
    ['abilities', '忍者与通灵兽技能图鉴', '', '普通技能与觉醒效果', config.characters.map(([name, move, effect, big, power]) =>
      '## ' + name + '\n\n- **' + move + '**　' + effect + '\n- **' + big + '**　' + power).join('\n\n')],
    ['tomes', '秘卷与禁术效果一览', '', '按当前战斗配置整理', Object.values(config.scrollBook)
      .map(([type, name, effect]) => '### ' + name + '　·　' + type + '\n\n' + effect).join('\n\n')]);
}

/**
 * @param {Array} row 栏目条目，最后一项可指定章节、图集或从规则生成的正文。
 * @returns {object} 只保留渲染与检索需要的字段，图片与视频不内嵌。
 */
function compile([id, title, src, summary = '', data]) {
  if (seen.has(id)) throw Error('重复编号 ' + id);
  seen.add(id);
  if (src && !exists(src)) throw Error('文件不存在 ' + src);
  const doc = { id, title, src, summary };
  if (Object.hasOwn(templates, id)) doc.roles = templates[id];
  if (Array.isArray(data)) {
    for (const item of data) {
      const file = item.image || item;
      if (!exists(file)) throw Error('原图不存在 ' + file);
    }
    return { ...doc, items: data };
  }
  if (!src) return { ...doc, text: data };
  if (src.endsWith('.md')) {
    const text = src === 'README.md' && id !== 'project' ? chapters.get(data || title) : read(src);
    if (!text) throw Error('未找到章节 ' + title);
    doc.text = text.replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  } else if (src.endsWith('.txt')) {
    doc.text = read(src).trim();
  } else if (src.endsWith('.json')) {
    const values = readJson(src);
    doc.blocks = Object.entries(values.sheets || values).map(([name, entry]) => {
      const image = match + '/' + (entry.out || 'Source/Paint/' + name + '.png');
      return { label: entry.out || name, source: entry.source, text: entry.prompt,
        image: exists(image) ? image : undefined };
    });
  } else if (id === 'art-book') {
    doc.keywords = read(src).split('<main>')[1].split('</main>')[0].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  } else if (id === 'kit') {
    doc.keywords = '弹窗复用 ' + Object.entries(dialogs).map(([group, rows]) =>
      group + ' ' + rows.map(([, name]) => name).join(' ')).join(' ');
  }
  return doc;
}

collect();
const out = path.join(root, 'wiki/data');
fs.mkdirSync(out, { recursive: true });
for (const [group, rows] of Object.entries(catalog)) {
  const docs = rows.map(compile);
  const data = '// 由 node tools/wiki/build.cjs 生成，原文见各条目的 src。\n' +
    'window.wikiData.' + group + ' = [\n' + docs.map(doc => JSON.stringify(doc)).join(',\n') + '\n];\n';
  const file = path.join(out, group + '.js');
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(file) || read(file) !== data) throw Error('请重建离线索引 ' + group);
  } else fs.writeFileSync(file, data);
}
console.log('设计资料', seen.size, '项');
