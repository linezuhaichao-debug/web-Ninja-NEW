import { Node, Rect, SpriteFrame, UITransform } from 'cc';
import type { Page } from './Layout';

/**
 * @param p 当前召集页。@param parent 柜体容器。
 * @returns 调整函数。按原 CSS 的 border-image 分为瓦檐、两侧立柱、底座。
 * 三段只引用公共纹理，不重新采样整张图；低屏及开奖记录打开时只改变中、下段高度。
 */
export function cabinet(p: Page, parent: Node) {
  const source = p.art.get('ui.cabinet');
  const { x, y, width, height } = source.rect;
  // 原图从瓦檐起到盘面 106px、盘面 216px、底座 119px（底部另有 4px 透明留白）。
  const cuts = [0, 106, 322, height];
  // 短屏的灯笼宽度固定，不能随中段缩短。盘面以下由原版 cabinet.clean 单独绘制。
  const short=p.height*18<p.width*35;
  const lamp=short?p.art.pic(parent,'lantern',0,0,6.1*9.75,139.88).node:null;
  const pieces = cuts.slice(0, 3).map((offset, i) => {
    const frame = new SpriteFrame();
    frame.texture = source.texture;
    frame.rect = new Rect(x, y + offset, width, cuts[i + 1] - offset);
    if (short && i===1) {
      const clean=p.art.get('cabinet.clean'),r=clean.rect;
      frame.texture=clean.texture;
      frame.rect=new Rect(r.x,r.y+r.height*.2615,r.width,r.height*(1-.2615-.3282));
    }
    const image = p.art.pic(parent, 'ui.cabinet', 0, 0, width, frame.rect.height);
    image.spriteFrame = frame;
    image.node.once(Node.EventType.NODE_DESTROYED, () => frame.destroy());
    return image.node.getComponent(UITransform)!;
  });
  lamp?.setSiblingIndex(-1);
  /** @param well 盘面高度。@param shelf 底座高度。@returns 无。 */
  return (well: number, shelf: number) => {
    const heights = [106.18, well, shelf - 4];
    let bottom = 4;
    for (let i = 2; i >= 0; i--) {
      const h = heights[i];
      const bare=short&&i===1;
      pieces[i].setContentSize(bare?(40+1.79*2)*9.75:width,h);
      pieces[i].node.setPosition(bare?0:.5,bottom+h/2);
      bottom += h;
    }
    lamp?.setPosition((1+6.1/2-20)*9.75,bottom-15.7*9.75-139.88/2);
  };
}

/**
 * @param p 当前页面。@param dock 默认导航高度。@param shown 是否打开开奖或记录。
 * @returns 当前导航高度。原版标签和头像锚定底部不动，只让出木底板上缘。
 */
export function ledgerDock(p: Page, dock: number, shown: boolean) {
  const height = shown ? 8.74 * 9.75 : dock;
  const plate = p.root.getChildByPath('Dock/ui.plinth');
  if (plate) {
    const extent = p.height / 2 + p.bottom;
    plate.setPosition(0, (9 - extent + height - dock) / 2);
    plate.getComponent(UITransform)!.height = height + 10 + extent;
  }
  return height;
}
