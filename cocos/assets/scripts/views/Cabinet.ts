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
  const pieces = cuts.slice(0, 3).map((offset, i) => {
    const frame = new SpriteFrame();
    frame.texture = source.texture;
    frame.rect = new Rect(x, y + offset, width, cuts[i + 1] - offset);
    const image = p.art.pic(parent, 'ui.cabinet', 0, 0, width, frame.rect.height);
    image.spriteFrame = frame;
    image.node.once(Node.EventType.NODE_DESTROYED, () => frame.destroy());
    return image.node.getComponent(UITransform)!;
  });
  /** @param well 盘面高度。@param shelf 底座高度。@returns 无。 */
  return (well: number, shelf: number) => {
    const heights = [106.18, well, shelf - 4];
    let bottom = 4;
    for (let i = 2; i >= 0; i--) {
      const h = heights[i];
      pieces[i].setContentSize(width, h);
      pieces[i].node.setPosition(0.5, bottom + h / 2);
      bottom += h;
    }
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
