'use strict';
// 转码 10-match 切图和主菜单背景。保留透明边和锚点，原画及 Unity 目录只读。
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const source = path.join(__dirname, 'design/ui-review/10-match');
const target = path.join(__dirname, 'assets/ui');
const sprites = new Map(require(path.join(source, 'sprites.json')).sprites.map((row) => [row.id, row]));
// 主菜单有独立原画，重新打包时不能用旧图鉴和背包覆盖。详情与布阵继续使用手册原图。
const menuScenes = ['collection', 'spirits', 'plaza', 'bag'];

// 同组按原始 ID 收录。角色切图只绑定同一角色，沿用存档中的图鉴编号。
const groups = {
  '': 'lantern cell raiders',
  face: '00 01 02 03 04 05 06 08 09',
  spirit: 'power rank skillPower digit0 digit1 digit2 digit3 digit4 digit5 digit6 digit7 digit8 digit9',
  'bar.enemy': 'track hp guard',
  battle: 'fightingface wave1 wave2 wave3 wave4 boss digit0 digit1 digit2 digit3 digit4 digit5 digit6 digit7 digit8 digit9 combo spinword',
  tome: 'paper short long fortune learned flame rain wind',
  'bar.load': 'track progress',
  'bar.ally': 'track hp',
  recap: 'shield foxBook emptyInk dash victoryMark defeatMark cheerPose restPose stage goldWash blueWash stat divider first reward track life floor confetti',
  road: 'mask pill pause energy charge glow cursor spent scene1 scene2 scene3 scene4 scene5 scene6 ogre frame focus paper brush seal clouds power swords clear tick next',
  guide: 'mask attention spark burst flare section stagePlate tabOn tabOff arrow oni',
  skill: 'scroll',
  finish: 'again',
  mid: 'sky jade',
  cabinet: 'clean',
  pool: 'plate icon cord shine',
  daily: 'plate icon cord shine',
  lever: 'socket axle arm guard ball stop',
  scene: 'duo logo pile eaves',
  bg: 'summon profile river stage.01 ' + menuScenes.join(' '),
  nav: 'plinth fox summon bag battle',
  hud: 'wallet avatar settings plus',
  glyph: 'next gear sound expand',
  money: 'coin ruby ticket',
  symbol: 'ninja fox blade star',
  rate: 'check',
  'btn.switch': 'on off thumb',
  tab: 'four.active four.idle',
  mini: 'sun jade red sky',
  art: 'deck spin strip fire bolt ice lotus luna demon result tassel jade hero fox akafull aka snow rock card slot page stage cta moon label token rockbase sun sky profilebox walletbox ruby voucher ledger prizeframe chance pout winners welcome ledgerline stamp redpaint goldedge summoncta',
  mark: 'cross journal gift bar chevron',
  v10: 'pauseframe spellframe bloodframe battleframe partyroll partyedit petselect emaknot combatseal bridgefield nightfield equipduo wispfox beast0 beast1 ninjaside palm equipfloor geardialog trainframe petfloor bagrack bagtitle gearburst bloomcloak fanleaf shuriken ivorykey head0 head1 head2 head3 blot',
  trim: 'chip rare check formation position edge toolbar ticket ticketOn down tabGold tabSilver tag lock collection name levelUp heart fine alert laurel heal yellow paper gearName transfer wash rays inkName gain materialBar picked empty slate strip inset statRow inkShort choice material',
  mount: 'blade back zoom arrow lens sun paper plus dot nameLong name steel',
  detail: 'counter chain back step skillBrush skillFrame identity tag level petOn petOff maple flamecut spiritfire',
  item: '13 15 16 17 19 20 21 22',
  fx: 'warning toast.ink cast.speed',
  status: 'check',
};

/**
 * @param {string} id 浏览器切图编号。
 * @param {boolean} menu 是否为主菜单独立背景。
 * @returns {string} 对应 PNG 原画的绝对路径。
 */
function sourceFile(id, menu) {
  if (menu) return path.join(__dirname, 'design/moonrise/menu', id + '.png');
  // 手册仅展示赤鬼，夜叉从项目已有的透明敌人图集取中间一格。
  if (id === 'raiders') return path.join(__dirname, 'design/raiders.png');
  const row = sprites.get(id);
  return path.join(source, 'Unity/Assets', row.pack, row.category, row.file);
}

/**
 * 按清单输出浏览器纹理。每次只在内存里解码一张，避免大场景同时占用显存。
 * @returns {Promise<void>} 任意缺图或编码失败时中断打包。
 */
async function pack() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    fs.mkdirSync(target, { recursive: true });
    const page = await browser.newPage({ offline: true });
    let size = 0,
      count = 0;
    for (const [prefix, keys] of Object.entries(groups)) {
      for (const key of keys.split(' ')) {
        const id = prefix ? prefix + '.' + key : key;
        const menu = prefix === 'bg' && menuScenes.includes(key);
        const png = fs.readFileSync(sourceFile(id, menu)).toString('base64');
        const data = await page.evaluate(async ({ png, menu }) => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + png;
          await img.decode();
          const canvas = document.createElement('canvas');
          // 主菜单沿用 3:7 的整屏纹理规格，其他切图保留原始像素尺寸。
          canvas.width = menu ? 1440 : img.width;
          canvas.height = menu ? 3360 : img.height;
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          const url = canvas.toDataURL('image/webp', 0.91);
          if (!url.startsWith('data:image/webp;')) throw Error('当前浏览器不支持 WebP 编码');
          return url.split(',')[1];
        }, { png, menu });
        const bytes = Buffer.from(data, 'base64');
        fs.writeFileSync(path.join(target, id + '.webp'), bytes);
        count++;
        size += bytes.length;
      }
    }
    console.log(count, '张晴岚月轮切图，共', size, '字节');
  } finally {
    await browser.close();
  }
}
pack();
