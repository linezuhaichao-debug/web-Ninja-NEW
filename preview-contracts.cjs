'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

/**
 * 截取动作册实际渲染的三个时点。技能、觉醒分别按各自的 hit 取样，使用原始画布的透明度和纵横比。
 * @param {number[]} roster 按阅读顺序排列的战斗编号
 * @returns {void} 在页面顶层放置用于浏览器截图的画布
 */
function compare(roster) {
  const get = (s) => document.querySelector(s);
  const width = 1196,
    row = 362,
    header = 108;
  const sheet = Object.assign(document.createElement('canvas'), {
    id: 'proof',
    width,
    height: header + row * roster.length + 8,
  });
  const ctx = sheet.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const { ink, paper, gold, red, sky, slate, night } = pigment;
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const title = (s, x, y, size, color, align = 'center') => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = '900 ' + size + 'px "Microsoft YaHei", sans-serif';
    ctx.fillText(s, x, y);
  };
  rect(0, 0, width, sheet.height, ink);
  rect(18, 17, 8, 37, red);
  title('通灵契约', 42, 49, 34, paper, 'left');
  title('忍战  ／  月下召集', width - 22, 44, 21, gold, 'right');
  const columns = [
    [8, 390, '起势   ·   0.12 秒', night, paper],
    [403, 390, '普通技   ·   命中', night, sky],
    [798, 390, '觉醒   ·   1.31 秒', slate, paper],
  ];
  columns.forEach(([x, w, text], i) => title(text, x + w / 2, 94, 22, [paper, sky, gold][i]));
  for (const [i, id] of roster.entries()) {
    get('nav [data-key="' + id + '"]').click();
    const y = header + row * i;
    get('#clips [data-key="skill"]').click();
    const range = get('input');
    // 进度条包含画外入场。第一列统一取落定后 0.12 秒，技能列各自标注命中时刻。
    const { duration, hit } = skillTiming(id);
    const lead = spiritShows[id]?.lead || 0;
    range.value = String(Math.round(1000 * (lead + .12) / (lead + duration)));
    range.dispatchEvent(new Event('input'));
    const draw = (index, source, label) => {
      const [x, w, , bg, fg] = columns[index];
      rect(x, y, w, row - 5, bg);
      const cx = x + w / 2;
      // 画布与动作册等比，标题区单独留出 45 像素，不压住下路脚底。
      ctx.drawImage(source, x, y, w, w * .8);
      title(label, cx, y + 342, 23, fg);
    };
    draw(0, get('#plates canvas'), get('h2').textContent);
    get('#clips [data-key="compare"]').click();
    get('#hit').click();
    document.querySelectorAll('#plates figure').forEach((figure, j) => {
      const caption = figure.querySelector('figcaption').textContent.split(' · ').at(-1);
      draw(j + 1, figure.querySelector('canvas'), j ? caption : caption + '　' + hit.toFixed(2) + ' 秒');
    });
  }
  sheet.style.cssText =
    'position:absolute;inset:0;z-index:9999;display:block;max-height:none;max-width:none;width:' +
    width +
    'px;height:' +
    sheet.height +
    'px';
  document.body.prepend(sheet);
}

/** @returns {Promise<void>} 在离线 Chrome 中生成五只契约兽的实机对照。 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1220, height: 1940 }, offline: true });
    await page.goto(pathToFileURL(path.join(__dirname, 'Moonrise.html')).href);
    await page.waitForSelector('#plates canvas');
    await page.evaluate(compare, [10, 8, 7, 9, 11]);
    fs.mkdirSync(path.join(__dirname, 'output'), { recursive: true });
    await page
      .locator('#proof')
      .screenshot({ path: path.join(__dirname, 'output', 'Moonrise-Contracts.png') });
    if (process.argv.includes('--video')) await require('./contract-film.cjs')(page);
  } finally {
    await browser.close();
  }
}
main();
