import { supplies } from './Supplies';
import { EventTouch, Graphics, Mask, Node, UITransform } from 'cc';
import { gold, ink, node } from '../arena/Controls';
import { lines, multipliers } from '../domain/Summon';
import type { DrawResult } from '../domain/Progress';
import { symbolKeys } from './Artwork';
import { tap, textAt } from './Layout';
import type { Page } from './Layout';
import { dockHeight, part, brown } from './Skin';
import { odds, showDraw } from './Records';

const sample = [1, 2, 0, 0, 3, 1, 2, 0, 2];

/** @param t 匀速时钟进度。@returns 原 HTML 的 cubic-bezier(.32,.04,.22,1) 位移。 */
function ease(t: number) {
  if (t >= 1) return 1;
  const cubic = (a: number, b: number, n: number) => 3 * (1-n) * n * ((1-n)*a+n*b) + n*n*n;
  let lo = 0, hi = 1;
  for (let i = 0; i < 14; i++) {
    const m = (hi + lo) / 2;
    if (cubic(0.32, 0.22, m) < t) lo = m; else hi = m;
  }
  return cubic(0.04, 1, hi);
}

/**
 * @param page 召集页，倍率只保留在本次会话。@param multiple 上一次选中的倍率。
 * @param choose 切换倍率。@param saved 扣券成功后刷新顶栏。
 * @returns 控制器。展示帧只读取已落盘的结果，不抽取也不二次入账。
 */
export function summon(page: Page, multiple: number, choose: (n: number) => void, saved: () => void) {
  const { root, s, art, top, bottom, session } = page;
  const room = top - bottom, dock = dockHeight(page);
  const base = bottom + dock;
  const shelf = dock === 105 ? 123.53 : 115.15;
  const well = dock === 105 ? 215.96 : 200.46;
  const height = 106.18 + well + shelf;
  const group = node(root, 'Cabinet', 0, base);
  const cast = Math.min(437, Math.max(205, (room - dock - height - 23.79) / 0.467));
  const ratio = cast / 405;
  part(page, group, 'twins', 0, height - 32 + 106 * ratio, 390 * ratio, 212 * ratio);
  part(page, group, 'cabinet', 0, (height + 4) / 2, 390, height - 4);
  const board = node(group, 'Board', -1.45, shelf + well / 2);
  board.getComponent(UITransform)!.setContentSize(234, well);
  board.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT;
  const rowHeight = well / 3;
  let display = s.history[0]?.board || sample;
  // 以四个可见单元复用一列。滚动序列为原三格、三组过渡符号和已提交的新三格。
  const reels = [0,1,2].map(col => {
    const entries = [0,1,2,3].map(row => {
      const tile = node(board, 'Cell', (col - 1) * 78, (1 - row) * rowHeight);
      art.pic(tile, 'cell', 0, 0, 81.9, rowHeight * 1.06);
      const face = art.pic(tile, symbolKeys[display[col + row % 3 * 3]], 0, 0, 79, rowHeight * 1.1);
      return { tile, face };
    });
    return { entries, stopped:false };
  });
  const cell = (i: number) => ({ x: (i % 3 - 1) * 78, y: (1 - Math.floor(i / 3)) * rowHeight });
  const g = node(board, 'Lines').addComponent(Graphics);
  /** @param result 上次或本次结果。@returns 无。按横、竖、斜顺序标出每条命中线。 */
  function mark(result?: DrawResult): void {
    g.clear();
    for (const reward of result?.rewards || []) {
      const path = lines[reward.line];
      const a = cell(path[0]), b = cell(path[2]);
      for (const [w, color] of [[7, ink], [4, gold]] as const) {
        g.lineWidth = w; g.strokeColor = color;
        g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
    }
  }
  mark(s.history[0]);
  let busy = false;
  for (const side of [-1, 1]) {
    const id = side < 0 ? 'pool' : 'daily';
    const tag = tap(group, id, 155 * side, height - 120, 67, 80, () => {
      if (!busy) side < 0 ? odds(page) : supplies(page);
    });
    part(page, tag, side < 0 ? 'left' : 'right', 0, 12);
    tag.on(Node.EventType.TOUCH_START, () => { tag.angle = side * 5; });
    for (const event of [Node.EventType.TOUCH_END, Node.EventType.TOUCH_CANCEL]) tag.on(event, () => { tag.angle = 0; });
  }
  const rates = node(group, 'Rates', 0, shelf * 0.701);
  const cost = textAt(group, 'Fare', '', 26, shelf * 0.302, 24, brown);
  art.pic(group, 'money.ticket', -22, shelf * 0.302, 47);
  const buttons = multipliers.map((m, i) => {
    const target = tap(rates, 'Rate' + m, (i - 1.5) * 64 + 0.5, 0, 62, 50, () => {
      if (busy) return;
      multiple = m;
      choose(m); refresh();
    });
    const img = art.pic(target, 'trim.ticket', 0, 0, 62, 42);
    const tick = art.pic(target, 'rate.check', m === 10 ? 20 : 14, 2, 15);
    return { img, tick, title:textAt(target, 'Value', '×' + m, 0, 2, 20, brown) };
  });
  function refresh(): void {
    cost.string = '×' + multiple;
    buttons.forEach(({ title, img, tick }, i) => {
      const active = multipliers[i] === multiple;
      img.spriteFrame = art.get(active ? 'trim.ticketOn' : 'trim.ticket');
      tick.node.active = active;
      title.node.setPosition(active ? -7 : 0, 2);
      title.fontSize = active ? 18 : 21;
    });
  }
  refresh();
  const lever = tap(group, 'Lever', 155, shelf + 31.2, 66, 191);
  art.pic(lever, 'lever.socket', 0, -43, 64, 123);
  art.pic(lever, 'trim.down', 0, -75, 30, 32);
  art.pic(lever, 'lever.axle', -3, -15, 32, 43);
  const arm = art.pic(lever, 'lever.arm', -1, 18, 31, 56);
  art.pic(lever, 'lever.guard', -3, -15, 32, 44);
  const grip = art.pic(lever, 'lever.ball', 0, 64, 64, 61);
  art.pic(lever, 'lever.stop', -28, -35, 31, 31);
  let drag: { id: number; start: number } | undefined;
  let elapsed = 0;
  let result: DrawResult | undefined;
  const travel = lever.getComponent(UITransform)!.height * 0.72;
  const pull = (progress: number) => {
    grip.node.setPosition(0, 64 - progress * 130.26);
    arm.node.setPosition(-1, 18 - progress * 53);
    arm.node.setScale(1, 1 - progress * 1.66, 1);
  };
  const progress = (e: EventTouch) => Math.max(0, Math.min(1, (drag!.start - e.getUILocation().y) / travel));
  const cancel = () => { drag = undefined; if (!busy) pull(0); };
  lever.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
    if (!busy && !drag && e.getID() != null) drag = { id: e.getID()!, start: e.getUILocation().y };
  });
  lever.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
    if (drag && e.getID() === drag.id) pull(progress(e));
  });
  lever.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => { if (drag?.id === e.getID()) cancel(); });
  lever.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
    if (!drag || e.getID() !== drag.id) return;
    const p = progress(e);
    cancel();
    if (busy || p < 0.45) return;
    if (page.s.tickets < multiple) { page.toast('抽卡券不足'); return; }
    try {
      const paid = session.submit(page.revision, { type: 'draw', multiple });
      if (!paid || typeof paid === 'boolean') { page.navigate(2); return; }
      result = paid;
      elapsed = 0;
      busy = true;
      reels.forEach(r => { r.stopped = false; });
      pull(1);
      mark();
      saved();
    } catch { page.toast('保存失败，请检查存储后重试'); }
  });
  return {
    cancel, locked: () => busy || !!drag,
    /** @param dt 真实秒数。@returns 无。三列到时各自显示已保存的最终符号。 */
    tick(dt: number) {
      if (!busy || !result) return;
      elapsed += dt;
      const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      reels.forEach((reel, col) => {
        if (reel.stopped) return;
        const t = reduced ? 1 : Math.min(1, elapsed / (0.56 + col * 0.165));
        const offset = 12 * ease(t);
        reel.entries.forEach(({ tile, face }, i) => {
          const index = Math.floor(offset) + i;
          const symbol = index < 3 ? display[3 * index + col] : index < 12 ?
            sample[index % 3 * 3 + (col + Math.floor(index / 3) - 1) % 3] :
            result!.board[(index - 12) % 3 * 3 + col];
          tile.setPosition((col - 1) * 78, (1 - index + offset) * rowHeight);
          face.spriteFrame = art.get(symbolKeys[symbol]);
        });
        if (t === 1) { reel.stopped = true; page.sound(3); }
      });
      if (!reels.every(r => r.stopped)) return;
      if (elapsed - dt < (reduced ? 0.001 : 0.89)) mark(result);
      if (elapsed < (reduced ? 0 : 0.89) + 0.65) return;
      pull(0);
      busy = false;
      mark(result);
      page.sound(result.rewards.length ? 1 : 0);
      display = result.board;
      showDraw(page, result);
    },
  };
}
