'use strict';

/**
 * 将同一角色的实机截图按行排列。所有图片都由浏览器从对应游戏页面的元素直接截取。
 * @param {object} browser 测试浏览器。@param {object} shots 按编号和场景保存的 PNG。
 * @param {number[]} roster 图鉴顺序。@param {number} scroll 卷轴编号。
 * @param {string[][]} labels 图鉴名称与品质。@returns {Promise<void>} 导出离线对照图。
 */
module.exports = async function portraitSheet(browser, shots, roster, scroll, labels) {
  const page = await browser.newPage({ viewport: { width: 1032, height: 900 }, deviceScaleFactor: 1.5, offline: true });
  const columns = {
    catalog: '图鉴', pick: '选择阵容', team: '出战小队', pool: '奖池',
    result: '转盘奖励', history: '转盘记录', bag: '养成道具', cost: '进阶消耗',
  };
  const materials = { bag: '养成道具', cost: '升级消耗', preview: '关卡奖励', recap: '通关结算' };
  const picture = (id,key) => `<img class="${key}" src="data:image/png;base64,${shots[id][key]}">`;
  await page.setContent(`<html lang="zh-CN"><style>
    *{box-sizing:border-box} body{margin:0;padding:28px 34px;background:#101328;color:#fff2cf;font:700 18px "Microsoft YaHei",sans-serif}
    h1{font-size:26px;margin:0 0 16px}small{font-weight:400;color:#93b8cd;font-size:15px;padding-left:20px}
    section{display:grid;grid-template-columns:110px 158px 132px repeat(6,1fr);align-items:center;justify-items:center}
    section:nth-child(odd),footer{background:#1d2340}section{height:112px;border-radius:6px}
    section.head{height:44px;color:#ffca47;font-size:16px}span{line-height:1.6;text-align:center}
    b{color:#93b8cd;font-size:15px;font-weight:400}img{width:70px;height:70px;object-fit:contain}
    .catalog{width:152px;height:102px}.pick{width:112px;height:100px}
    .history{width:60px;height:60px}footer{display:flex;align-items:center;justify-content:space-around;border-radius:6px;padding:18px 8px}
    h2{margin:24px 0 12px;font-size:22px}footer span{display:flex;align-items:center;gap:12px}
  </style><h1>忍者与通灵兽<small>图鉴品质与碎片对照　·　390 × 844 实机截图</small></h1>
    <section class="head"><span>角色 / 品质</span>${Object.values(columns).map(title=>'<span>'+title+'</span>').join('')}</section>
    ${roster.map(id=>`<section><span>${labels[id][0]}<br><b>${labels[id][1]}色</b></span>
      ${Object.keys(columns).map(key=>picture(id,key)).join('')}</section>`).join('')}
    <h2>${labels[scroll][0]}<small>通用消耗品　·　无品质分级</small></h2>
    <footer>${Object.entries(materials).map(([key,title])=>`<span>${picture(scroll,key)}${title}</span>`).join('')}</footer></html>`);
  await page.evaluate(async () => { await Promise.all([...document.images].map(img => img.decode())); });
  await page.screenshot({ path: 'output/Moonrise-Portraits.jpg', fullPage: true, quality: 96 });
  await page.close();
};
