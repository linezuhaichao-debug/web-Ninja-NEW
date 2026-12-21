import { Color, Label, Node, view } from 'cc';
import { action, gold, ink, label, night, plate } from '../arena/Controls';
import { ready, tasks, ticketLimit, ticketPrice } from '../domain/Economy';
import { GameSession } from '../app/GameSession';
import type { Order } from '../app/GameSession';
import { RewardedVideo } from '../platform/RewardedVideo';

/** 钱包只展示已提交快照。交易失败留在当前弹层，允许查看实际余额。 */
export class Wallet {
  private readonly root: Node;
  private readonly balance: Label;
  private readonly stock: Label;
  private readonly warning: Label;
  private readonly amount: Label;
  private readonly watch: Label;
  private readonly daily: Label;
  private readonly task: Label;
  private revision = -1;
  private count = 1;
  private limit = 0;
  private available = -1;
  private busy = false;

  /**
   * @param parent 弹层父节点。@param session 永久进度。@param video 共用广告实例。
   * @param close 返回原页面并刷新余额。
   */
  constructor(parent: Node, private readonly session: GameSession, private readonly video: RewardedVideo,
    close: () => void, currency = 1) {
    const { width, height } = view.getVisibleSize();
    this.root = plate(parent, 'WalletDialog', width, height, 0, new Color(16, 19, 40, 208));
    this.root.on(Node.EventType.TOUCH_START, () => {});
    const sheet = plate(this.root, 'Sheet', 350, 460, 0, night, 20);
    label(sheet, 'Title', ['铜钱 · 培养消耗', '红玉钱包', '抽卡券 · 召集消耗'][currency], 193, 21);
    this.balance = label(sheet, 'Balance', '', 151, 26, gold);
    this.stock = label(sheet, 'Stock', '', 111, 16);
    this.warning = label(sheet, 'Notice', '', 73, 15);
    this.watch = action(sheet, 'Watch', '看广告', 0, 26, 266, () => this.video.activate(), true);
    if (video.snapshot().phase === 'disabled') {
      label(sheet, 'Source', ['通关和每日补给可得铜钱', '每日补给可领取 100 红玉', '首通、任务和补给均可获得'][currency], 26, 16);
    }
    const order = plate(sheet, 'Order', 324, 58, -36, ink, 14);
    this.amount = label(order, 'Amount', '', 0, 16);
    action(order, 'Minus', '−', -133, 0, 48, () => this.adjust(-1));
    action(order, 'Plus', '＋', 72, 0, 48, () => this.adjust(1));
    action(order, 'Max', '最大', 128, 0, 58, () => this.adjust(this.limit));
    this.amount.node.setPosition(-31, 0);
    action(sheet, 'Exchange', '确认兑换', 0, -96, 240, () => this.submit({ type: 'exchange', count: this.count }), true);
    this.daily = action(sheet, 'Daily', '每日补给', -81, -150, 158, () => this.submit({ type: 'daily' }));
    this.task = action(sheet, 'Task', '累计任务', 81, -150, 158, () => this.submit({ type: 'task', id: this.available }));
    action(sheet, 'Dismiss', '返回', 0, -201, 160, () => {
      this.video.leave();
      this.root.destroy();
      close();
    });
    this.refresh();
  }

  /** @param delta 张数变化量。@returns 无。始终按整数给出精确报价。 */
  private adjust(delta: number): void {
    this.count = Math.max(1, Math.min(this.limit, this.count + delta));
    this.amount.string = this.count * ticketPrice + ' 玉换 ' + this.count + ' 券';
    this.amount.fontSize = this.amount.string.length > 13 ? 14 : 16;
  }

  /** @param order 本次确认的操作。@returns 无。阻止触摸连点和过期报价。 */
  private submit(order: Order): void {
    if (this.busy) return;
    this.busy = true;
    setTimeout(() => { this.busy = false; }, 300);
    try {
      const ok = this.session.submit(this.revision, order);
      this.refresh();
      this.warning.string = ok ? (order.type === 'exchange' ? '兑换成功' : '奖励已到账') :
        order.type === 'daily' ? '今日已领取' : order.type === 'task' ? '暂无可领取任务' : '红玉不足或报价已更新';
    } catch {
      this.refresh();
      this.warning.string = '未能确认保存，请检查存储空间';
    }
  }

  /** @returns 无。未开通时隐藏观看按钮，广告异常不阻断原有免费产出。 */
  refresh(): void {
    const { phase, message } = this.video.snapshot();
    this.watch.node.parent!.active = ['ready', 'pending', 'blocked', 'unavailable'].includes(phase);
    this.watch.string = phase === 'pending' ? '重新入账' : phase === 'unavailable' ? '重新加载广告' :
      phase === 'blocked' ? '重新检查存储' : '看广告得 1,000 红玉';
    try {
      const { progress: s, revision, recovered } = this.session.read();
      this.revision = revision;
      this.balance.string = s.rubies.toLocaleString('en-US') + ' 红玉';
      this.stock.string = '铜钱 ' + s.gold + '    抽卡券 ' + s.tickets;
      this.warning.string = recovered ? '已恢复上一次有效存档' : message;
      this.limit = ticketLimit(s);
      this.adjust(0);
      this.available = tasks.findIndex((_, i) => ready(s, i));
      this.task.string = this.available < 0 ? '任务 · 暂无奖励' : tasks[this.available][0] + ' · 领取';
      this.daily.string = this.session.date() === s.daily ? '今日已领取' : '领取每日补给';
    } catch {
      this.revision = -1;
      this.balance.string = '存档不可用';
      this.warning.string = '请检查存储，已有数据不会被覆盖';
    }
  }
}
