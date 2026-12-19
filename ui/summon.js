'use strict';
const reelSymbols = ['symbol.ninja', 'symbol.fox', 'symbol.blade', 'symbol.star'];

/** @param {number} type 盘面符号 ID。@returns {string} 小盘和概率页共用的图案。 */
function symbolArt(type) {
  return piece(reelSymbols[type], 'badge');
}

/** @param {number[]} board 按行保存的九格。@param {number} col 列号。@returns {string} 自上而下的滚筒。 */
function column(board, col) {
  return [col, col + 3, col + 6]
    .map((index) => {
      const type = board[index];
      return `<div class="face" data-symbol="${type}"><span class="reelArt">${piece(reelSymbols[type])}</span><strong>${groups[type]}</strong></div>`;
    })
    .join('');
}

/** @returns {string} 四档倍率和实际扣券量，选中态额外带勾。 */
function controls() {
  return `<div class="rates" role="group" aria-label="转盘倍率">${multipliers
    .map(
      (n) =>
        `<button data-do="rate:${n}" aria-pressed="${multiple === n}"><span class="ratePlate">×${n}${multiple === n ? piece('rate.check') : ''}</span></button>`,
    )
    .join('')}</div>
    <div class="cost" aria-live="polite"><span class="srOnly">消耗抽卡券</span>${currencyIcon('tickets', 'fare')}<b>×${multiple}</b></div>
    <div class="wheelHint srOnly" role="status">${multiple > s.tickets ? '抽卡券不足，降低倍率或补充抽卡券' : '下拉摇杆，每条中奖线抽 ' + multiple + ' 次'}</div>`;
}

/**
 * 吊牌的绳结、底片和图标沿用原图像素坐标，整组绕同一钉位转动。
 * @param {boolean} right 是否为补给吊牌。@returns {string} 带独立热区的吊牌。
 */
function pendant(right) {
  const id = right ? 'daily' : 'pool';
  const label = right ? '每日补给和任务奖励' : '概率说明和转盘记录';
  const layer = (name, x, y, w, h) =>
    `<image class="${name}" href="${uiSource(id + '.' + name)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  return `<button data-do="${id}" class="pendant" title="${label}" aria-label="${label}">
    <svg viewBox="0 0 204 319" aria-hidden="true">
      ${layer('plate', 0, 97, 204, 222)}
      ${right ? layer('icon', 44, 160, 116, 118) : layer('icon', 39, 152, 128, 126)}
      ${layer('shine', 0, 97, 204, 222)}
      ${layer('cord', right ? 24 : 86, 0, 94, 158)}
    </svg></button>`;
}

/** @returns {string} 用最新盘面还原正面召集柜。底板始终与动态控件分离。 */
function home() {
  const last = s.history[0];
  return `<div class="moonUI shrine">
    <div class="summonCast">${piece('scene.duo')}</div>
    <div class="machine">
      ${piece('lantern', 'cabinetLamp')}
      <div class="windows">${[0, 1, 2].map((i) => `<div class="reel">${column(last?.board || sample, i)}</div>`).join('')}${marks(last?.rewards || [])}</div>
      <button class="lever" aria-label="下拉摇杆转动一次" aria-keyshortcuts="ArrowDown">
        ${piece('lever.socket', 'leverBase')}${piece('trim.down', 'leverArrow')}
        ${piece('lever.axle', 'pullAxle')}${piece('lever.arm', 'pullArm')}
        ${piece('lever.guard', 'pullGuard')}${piece('lever.ball', 'grip')}${piece('lever.stop', 'pullStop')}
      </button>
      <div class="controls">${controls()}</div>
      ${pendant(false)}${pendant(true)}
    </div></div>`;
}
