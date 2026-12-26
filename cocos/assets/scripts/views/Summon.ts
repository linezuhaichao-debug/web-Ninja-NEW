import { supplies } from './Supplies';
import { Graphics, Mask, Node, UIOpacity, UITransform, view } from 'cc';
import { alignCaption, gold, ink, node } from '../arena/Controls';
import { lines, multipliers } from '../domain/Summon';
import type { DrawResult } from '../domain/Progress';
import { symbolKeys } from './Artwork';
import { tap, textAt } from './Layout';
import type { Page } from './Layout';
import { dockHeight, part, brown } from './Skin';
import { odds, showDraw } from './Records';
import { curve, leverControl, reducedMotion } from './Lever';
import { cabinet, ledgerDock } from './Cabinet';

/** @param art 盘面内的静止精灵。@returns 无。仅把图片边界贴合设备像素，不改变滚筒位移与按钮热区。 */
function alignArt(art: Node) {
  const rect=art.getComponent(UITransform)!;
  const pixel=view.getScaleX();
  if (pixel<=0) return;
  const snap=(v:number)=>Math.round(v*pixel)/pixel;
  const {x,y}=art.worldPosition;
  const l=snap(x-rect.width/2), r=snap(x+rect.width/2);
  const t=snap(y+rect.height/2), b=snap(y-rect.height/2);
  rect.setContentSize(r-l,t-b);
  art.setPosition(art.position.x+(l+r)/2-x,art.position.y+(t+b)/2-y);
}

const sample = [1, 2, 0, 0, 3, 1, 2, 0, 2];

/**
 * @param page 召集页，倍率只保留在本次会话。@param multiple 上一次选中的倍率。
 * @param choose 切换倍率。@param saved 扣券成功后刷新顶栏。
 * @returns 控制器。展示帧只读取已落盘的结果，不抽取也不二次入账。
 */
export function summon(page: Page, multiple: number, choose: (n: number) => void, saved: () => void) {
  const { root, s, art, top, bottom, session } = page;
  const room = top - bottom, dock = dockHeight(page);
  const base = bottom + dock;
  // 同 ui/summon.css、ui/ledger.css 的 18:35 断点，保留 rem 小数，不能从取整后的底栏高度反推。
  const short = page.height < page.width * 35 / 18;
  const rem = 9.75;
  const shelf = (short ? 11.81 : 12.67) * rem;
  const well = (short ? 20.56 : 22.15) * rem;
  const height = 10.89 * rem + well + shelf;
  const group = node(root, 'Cabinet', 0, base);
  const cast = Math.min(437, Math.max(205, (room - dock - height - 23.79) / 0.467));
  const ratio = cast / 405;
  const twins = part(page, group, 'twins', 0, height - 32 + 106 * ratio, 390 * ratio, 212 * ratio);
  if (!short) alignArt(twins.node);
  const fit = cabinet(page, group);
  fit(well, shelf);
  const board = node(group, 'Board', -1.45, shelf + well / 2);
  board.getComponent(UITransform)!.setContentSize(234, well);
  board.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT;
  const rowHeight = well / 3, symbolSize = Math.min(78.78, rowHeight * 1.1);
  let display = s.history[0]?.board || sample;
  // 以四个可见单元复用一列。滚动序列为原三格、三组过渡符号和已提交的新三格。
  const reels = [0,1,2].map(col => {
    const entries = [0,1,2,3].map(row => {
      const tile = node(board, 'Cell', (col - 1) * 78, (1 - row) * rowHeight);
      art.pic(tile, 'cell', 0, 0, 81.9, rowHeight * 1.06);
      const face = art.pic(tile, symbolKeys[display[col + row % 3 * 3]], 0, 0, symbolSize, symbolSize);
      alignArt(face.node);
      return { tile, face };
    });
    return { entries, stopped:false };
  });
  const cell = (i: number) => ({ x: (i % 3 - 1) * 78, y: (1 - Math.floor(i / 3)) * rowHeight });
  const layer = node(board, 'Lines');
  const alpha = layer.addComponent(UIOpacity);
  const g = node(layer, 'Ink').addComponent(Graphics);
  g.lineCap = Graphics.LineCap.ROUND;
  let age = 0;
  /** @param result 上次或本次结果。@returns 无。按横、竖、斜顺序标出每条命中线。 */
  function mark(result?: DrawResult): void {
    g.clear();
    alpha.opacity = 255;
    age = 0;
    layer.active = !!result?.rewards.length;
    for (const reward of result?.rewards || []) {
      const path = lines[reward.line];
      const a = cell(path[0]), b = cell(path[2]);
      for (const [w, color] of [[4.485, ink], [2.145, gold]] as const) {
        g.lineWidth = w; g.strokeColor = color;
        g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
    }
  }
  mark(s.history[0]);
  let busy = false, elapsed = 0, fast = false;
  let result: DrawResult | undefined;
  const lever = leverControl(page, group, shelf, () => busy, startSpin);
  const locked = () => busy || lever.dragging();
  const tags: { tick(dt: number): void }[] = [];
  for (const side of [-1, 1]) {
    const id = side < 0 ? 'pool' : 'daily';
    // 吊牌锚点与 ui/summon.css 的 .65rem 左右内边距、8.275rem 顶边和 8.2rem 高度相同。
    const tag = tap(group, id, 15.9*rem*side, height - 12.375*rem, 67.28, 80, () => {
      if (locked()) return;
      page.sound(0);
      side < 0 ? odds(page,multiple) : supplies(page);
    });
    // SVG 以吊绳钉位为轴，按钮本身不跟随旋转，保证热区和原版一致。
    const x = side < 0 ? 10.31 : -13.06;
    const pivot = node(tag, 'Cord', x, 58.37);
    const pendant=part(page, pivot, side < 0 ? 'left' : 'right', -x, -45.16);
    if (!short) alignArt(pendant.node);
    let pressed = 0, start = 0, target = 0, time = 0.14;
    const turn = (value: number) => { start = pressed; time = 0; target = value; };
    tag.on(Node.EventType.TOUCH_START, () => turn(reducedMotion() ? 0 : 1));
    for (const event of [Node.EventType.TOUCH_END, Node.EventType.TOUCH_CANCEL]) tag.on(event, () => turn(0));
    tags.push({ tick(dt) {
      if (time >= 0.14) return;
      time += dt;
      pressed = start + (target - start) * curve(time / 0.14, 0, 0, 0.58, 1);
      pivot.angle = side * 5 * pressed;
      pivot.setScale(1 - 0.06 * pressed, 1 - 0.06 * pressed, 1);
    } });
  }
  const rates = node(group, 'Rates', 0, shelf * 0.701);
  const cost = textAt(group, 'Fare', '', 25.83, shelf * 0.302, 23.89, brown);
  const token = art.pic(group, 'money.ticket', -22, shelf * 0.302, 47.29);
  // 四档共用同一 CSS grid，左右留白非对称。保留小数直至绘制，避免外侧按键跨过取整边界。
  const step = (40 - 6.92 - 7.035 + .24) * rem / multipliers.length;
  const center = (7.035 - 6.92) * rem / 2;
  const buttons = multipliers.map((m, i) => {
    const target = tap(rates, 'Rate' + m, (i - 1.5) * step + center, 0, 62, 50, () => {
      if (locked()) return;
      page.sound(0);
      multiple = m;
      choose(m); refresh();
    });
    target.on(Node.EventType.TOUCH_START, () => {
      if (!reducedMotion()) target.setScale(0.97, 0.97, 1);
    });
    for (const e of [Node.EventType.TOUCH_END, Node.EventType.TOUCH_CANCEL]) target.on(e, () => target.setScale(1, 1, 1));
    const img = art.pic(target, 'trim.ticket', 0, 0, step-.24*rem, 4.3*rem);
    if (!short) alignArt(img.node);
    const tick = art.pic(target, 'rate.check', m === 10 ? 20 : 14, 2, 15);
    return { img, tick, title:textAt(target, 'Value', '×' + m, 0, 2, 20, brown) };
  });
  function refresh(): void {
    cost.string = '×' + multiple;
    cost.node.setPosition(25.83,shelf*.302);
    alignCaption(cost,true);
    token.node.setPosition(multiple === 10 ? -29.5 : -21.25, shelf * 0.302);
    buttons.forEach(({ title, img, tick }, i) => {
      const active = multipliers[i] === multiple;
      img.spriteFrame = art.get(active ? 'trim.ticketOn' : 'trim.ticket');
      tick.node.active = active;
      title.node.setPosition(active ? -7.6 : 0, .225*rem);
      title.fontSize = (active ? 1.95 : 2.18)*rem;
      alignCaption(title,true);
    });
  }
  refresh();

  /** @param shown 开奖或记录蒙层是否出现。@returns 无。沿用 ui/ledger.css 的底柜收拢，保留已抽出的盘面。 */
  page.ledger = (shown: boolean) => {
    const foot = ledgerDock(page, dock, shown);
    const lower = shown ? room * 0.218 - foot : shelf;
    const middle = shown ? (short ? 43.26 : 45.704) * rem - 10.89 * rem - lower : well;
    group.setPosition(0, bottom + foot);
    twins.node.active = cost.node.active = token.node.active = !shown;
    fit(middle, lower);
    board.setPosition(-1.45, lower + middle / 2);
    board.setScale(1, middle / well, 1);
    for (const reel of reels) for (const { face } of reel.entries) {
      face.node.setScale(1, well / middle, 1);
    }
    lever.place(lower);
    rates.setPosition(0, lower * (shown ? 0.52 : 0.701));
    for (const { img } of buttons) img.node.setScale(shown ? 0.85 : 1, shown ? 3.69 / 4.30 : 1, 1);
    if (!shown) mark(result || s.history[0]);
  };

  /** @returns 无。先扣券并保存，再按已保存的九格开转。 */
  function startSpin() {
    if (page.s.tickets < multiple) { page.toast('抽卡券不足'); return; }
    try {
      const paid = session.submit(page.revision, { type: 'draw', multiple });
      if (!paid || typeof paid === 'boolean') { page.navigate(2); return; }
      result = paid;
      elapsed = 0;
      busy = true;
      reels.forEach(r => { r.stopped = false; });
      fast = reducedMotion();
      mark();
      saved();
      page.sound(2);
    } catch { page.toast('保存失败，请检查存储后重试'); }
  }
  return {
    cancel: lever.cancel, locked,
    /** @param dt 真实秒数。@returns 无。三列到时各自显示已保存的最终符号。 */
    tick(dt: number) {
      lever.tick(dt);
      for (const tag of tags) tag.tick(dt);
      if (layer.active && !reducedMotion()) {
        age += dt;
        // 原版 clearLine 的 backwards 填充覆盖 flashLine，前 850 毫秒保持不透明。
        if (age >= 0.85) alpha.opacity = Math.round(255 * (1 - curve(age - 0.85)));
        if (age >= 1.85) layer.active = false;
      }
      if (!busy || !result) return;
      const rolling = !reels[2].stopped;
      // 与 Web Animations 的毫秒轴一致，避免 559 + 1 毫秒因浮点误差多等一帧。
      elapsed += dt * 1000;
      reels.forEach((reel, col) => {
        if (reel.stopped) return;
        const t = fast ? 1 : Math.min(1, (elapsed + 1e-7) / (560 + col * 165));
        const offset = 12 * curve(t, 0.32, 0.04, 0.22, 1);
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
      if (rolling) mark(result);
      if (elapsed + 1e-7 < (fast ? 0 : 890) + 650) return;
      lever.reset();
      busy = false;
      if (result.rewards.length) page.sound(1);
      display = result.board;
      showDraw(page, result);
    },
  };
}
