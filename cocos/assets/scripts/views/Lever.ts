import { EventKeyboard, EventTouch, Graphics, input, Input, KeyCode, Node, UITransform } from 'cc';
import { gold, node } from '../arena/Controls';
import { tap } from './Layout';
import type { Page } from './Layout';

/** @returns 当前是否按原网页的减少动态效果设置立即切换动作。 */
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** @param t 时间进度。@param x1,y1,x2,y2 CSS 贝塞尔控制点，默认 ease。@returns 对应时刻的位移。 */
export function curve(t: number, x1 = 0.25, y1 = 0.1, x2 = 0.25, y2 = 1) {
  if (t <= 0 || t >= 1) return t <= 0 ? 0 : 1;
  const cubic = (a: number, b: number, n: number) => 3 * (1-n) * n * ((1-n)*a+n*b) + n*n*n;
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) {
    const m = (hi + lo) / 2;
    if (cubic(x1, x2, m) < t) lo = m; else hi = m;
  }
  return cubic(y1, y2, hi);
}

/**
 * @param page 主页。@param group 召集柜。@param shelf 奖券底座高度。
 * @param spinning 转动时锁定输入。@param submit 仅在松手距离足够或聚焦后按向下键时调用。
 * @returns 跟手、回弹和失焦控制。触摸中断不扣券，松手只提交一次。
 */
export function leverControl(page: Page, group: Node, shelf: number, spinning: () => boolean, submit: () => void) {
  const { art } = page;
  const w = 65.52, h = 191.1;
  const lever = tap(group, 'Lever', 155.13, shelf + 31.2, w, h);
  const area = lever.getComponent(UITransform)!;
  art.pic(lever, 'lever.socket', 0, -43.7, 64.35, 123.27);
  art.pic(lever, 'trim.down', 0, -75.79, 30.31, 32.05);
  art.pic(lever, 'lever.axle', -2.73, -14.68, 32.36, 42.64);
  const arm = art.pic(lever, 'lever.arm', -0.6, 17.73, 31.2, 55.59).node;
  art.pic(lever, 'lever.guard', -2.73, -15.27, 32.36, 43.81);
  const grip = art.pic(lever, 'lever.ball', 0, 64.35, 64.35, 61.43).node;
  const ring = node(grip, 'Ready').addComponent(Graphics);
  ring.lineWidth = 3;
  ring.strokeColor = gold;
  ring.ellipse(0, 0, 33.68, 32.21);
  ring.stroke();
  ring.node.active = false;
  art.pic(lever, 'lever.stop', -28.95, -35, 31, 31);
  let drag: { id: number; start: number } | undefined;
  let position = 0, from = 0, target = 0, time = 0.24, focus = false;

  /** @param p 当前拉杆行程。@returns 无。杆身绕 107% 处的轴心翻转，球头独立下移。 */
  function pose(p: number) {
    position = p;
    grip.setPosition(0, 64.35 - p * 130.26);
    arm.setPosition(-0.6, 17.73 - p * 55.59 * 0.57 * 1.66);
    arm.setScale(1, 1 - p * 1.66, 1);
    ring.node.active = !!drag && p >= 0.45;
  }

  /** @param end 释放后的位置，1 为转动锁止，0 为返回。@returns 无。 */
  function release(end: number) {
    drag = undefined;
    area.setContentSize(w, h);
    ring.node.active = false;
    from = position;
    target = end;
    time = reducedMotion() || from === end ? 0.24 : 0;
    if (time) pose(end);
  }

  const progress = (e: EventTouch) => Math.max(0, Math.min(1, (drag!.start - e.getUILocation().y) / (0.72 * h)));
  const cancel = () => { focus = false; if (drag) release(0); };
  const spin = () => {
    submit();
    if (spinning()) { focus = false; release(1); }
  };
  // 外部按钮取得焦点后不能通过键盘在弹窗背后发起抽取。
  page.root.on(Node.EventType.TOUCH_START, () => { focus = false; }, undefined, true);
  const key = (e: EventKeyboard) => {
    if (focus && lever.activeInHierarchy && e.keyCode === KeyCode.ARROW_DOWN && !spinning() && !drag) spin();
  };
  input.on(Input.EventType.KEY_DOWN, key);
  lever.once(Node.EventType.NODE_DESTROYED, () => input.off(Input.EventType.KEY_DOWN, key));
  lever.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
    const id = e.getID();
    if (spinning() || drag || id == null) return;
    drag = { id, start: e.getUILocation().y };
    focus = true;
    // Creator 把在节点外松手转成 TOUCH_CANCEL。仅捕获期间扩大，系统取消仍走原事件。
    area.setContentSize(2 * page.width, 2 * page.height);
    pose(0);
  });
  lever.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
    if (drag && e.getID() === drag.id) pose(progress(e));
  });
  lever.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => { if (drag?.id === e.getID()) cancel(); });
  lever.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
    if (!drag || e.getID() !== drag.id) return;
    const distance = progress(e);
    release(0);
    if (distance >= 0.45) spin();
    else page.toast('按住红色摇杆，向下拉过箭头再松手');
  });
  return {
    cancel, reset: () => release(0), dragging: () => !!drag,
    place: (height: number) => lever.setPosition(155.13, height + 31.2),
    /** @param dt 帧间隔秒。@returns 无。拖动时跟手，释放后用 240 毫秒 CSS ease。 */
    tick(dt: number) {
      if (drag || time >= 0.24) return;
      time += dt;
      pose(from + (target - from) * curve(time / 0.24));
    },
  };
}
