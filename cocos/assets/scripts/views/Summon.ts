import { supplies } from './Supplies';
import { EventTouch, Graphics, Node, Sprite, UITransform } from 'cc';
import { gold, ink, label, node } from '../arena/Controls';
import { lines, multipliers } from '../domain/Summon';
import type { DrawResult } from '../domain/Progress';
import { symbolKeys } from './Artwork';
import { tap, textAt } from './Layout';
import type { Page } from './Layout';
import { history, showDraw } from './Records';

const sample = [1, 2, 0, 0, 3, 1, 2, 0, 2];

/**
 * @param page 召集页，倍率只保留在本次会话。@param multiple 上一次选中的倍率。
 * @param choose 切换倍率。@param saved 扣券成功后刷新顶栏。
 * @returns 控制器。展示帧只读取已落盘的结果，不抽取也不二次入账。
 */
export function summon(page: Page, multiple: number, choose: (n: number) => void, saved: () => void) {
  const { root, s, art, top, bottom, session } = page;
  const room = top - bottom;
  const base = bottom + (room > 760 ? 145 : 107);
  const height = Math.min(446, (top - base - 74) * 0.76);
  const scale = height / 446;
  const group = node(root, 'Cabinet', 0, base);
  const duo = Math.min(413, (top - base - height + 4) * 1.99);
  art.pic(group, 'scene.duo', 0, height - 24 + duo * 0.235, duo);
  art.pic(group, 'cabinet.clean', 0, height / 2, 420, height);
  const y = (n: number) => n * scale;
  const display = s.history[0]?.board || sample;
  const board = node(group, 'Board', -1, y(224));
  const cell = (i: number) => ({ x: (i % 3 - 1) * 78, y: y((1 - Math.floor(i / 3)) * 72) });
  const faces = display.map((id, i) => {
    const at = cell(i);
    art.pic(board, 'cell', at.x, at.y, 79, y(74));
    return art.pic(board, symbolKeys[id], at.x, at.y, Math.min(76, y(83)), y(72));
  });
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
  art.pic(group, 'lantern', -155, y(218), 52, y(128));
  let busy = false;
  for (const side of [-1, 1]) {
    const kind = side < 0 ? 'pool' : 'daily';
    const tag = tap(group, kind, 153 * side, y(312), 64, 72, () => {
      if (!busy) side < 0 ? history(page) : supplies(page);
    });
    art.pic(tag, kind + '.plate', 0, 0, 63, 65);
    art.pic(tag, kind + '.cord', -side * 7, 35, 26, 43);
    art.pic(tag, kind + '.icon', 0, -2, 39, 39);
  }
  const rates = node(group, 'Rates', 0, y(84));
  const cost = textAt(group, 'Fare', '', 14, y(42), 21, ink);
  art.pic(group, 'money.ticket', -24, y(42), 37, y(27));
  const buttons = multipliers.map((m, i) => {
    const target = tap(rates, 'Rate' + m, (i - 1.5) * 64, 0, 63, 50, () => {
      if (busy) return;
      multiple = m; choose(m); refresh();
    });
    const img = art.pic(target, 'trim.ticket', 0, 0, 62, Math.max(35, y(43)));
    return { img, title: label(target, 'Value', '', 1, 17, ink) };
  });
  function refresh(): void {
    cost.string = '×' + multiple;
    buttons.forEach(({ title, img }, i) => {
      const active = multipliers[i] === multiple;
      img.spriteFrame = art.get(active ? 'trim.ticketOn' : 'trim.ticket');
      title.string = '×' + multipliers[i] + (active ? '✓' : '');
    });
  }
  refresh();
  const lever = tap(group, 'Lever', 155, y(147), 66, y(202));
  art.pic(lever, 'lever.socket', 0, -y(41), 57, y(113));
  art.pic(lever, 'trim.down', 0, -y(69), 27);
  const arm = art.pic(lever, 'lever.arm', 0, y(26), 24, y(75));
  art.pic(lever, 'lever.guard', 0, -y(9), 31);
  const grip = art.pic(lever, 'lever.ball', 0, y(65), 59, 56);
  let drag: { id: number; start: number } | undefined;
  let elapsed = 0;
  let result: DrawResult | undefined;
  const travel = lever.getComponent(UITransform)!.height * 0.72;
  const pull = (progress: number) => {
    const at = y(65) - progress * y(134);
    grip.node.setPosition(0, at);
    arm.node.setPosition(0, (at - y(8)) / 2);
    arm.node.setScale(1, 1 - progress * 1.8, 1);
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
    if (page.s.tickets < multiple) { page.toast('抽卡券不足，请降低倍率或补充抽卡券'); page.wallet(); return; }
    try {
      const paid = session.submit(page.revision, { type: 'draw', multiple });
      if (!paid || typeof paid === 'boolean') { page.navigate(2); return; }
      result = paid;
      elapsed = 0;
      busy = true;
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
      pull(Math.max(0, 1 - elapsed * 4));
      const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      faces.forEach((face: Sprite, i) => {
        const stop = reduced ? 0.1 : 0.56 + i % 3 * 0.165;
        const id = elapsed >= stop ? result!.board[i] : (i + Math.floor(elapsed * 21)) % 4;
        face.spriteFrame = art.get(symbolKeys[id]);
        if (elapsed < stop && !reduced) face.node.setPosition(cell(i).x, cell(i).y + 6 * Math.sin(elapsed * 85));
        else face.node.setPosition(cell(i).x, cell(i).y);
      });
      if (elapsed < (reduced ? 0.18 : 1.08)) return;
      busy = false;
      mark(result);
      page.sound(result.rewards.length ? 1 : 0);
      showDraw(page, result);
    },
  };
}
