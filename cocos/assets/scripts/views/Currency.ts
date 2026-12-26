import { Color, EditBox, Label } from 'cc';
import { plate } from '../arena/Controls';
import { ticketCost, ticketLimit, ticketPrice } from '../domain/Economy';
import { RewardedVideo } from '../platform/RewardedVideo';
import { sheet, key, title, crimson, brown } from './Skin';
import { tap, textAt } from './Layout';
import type { Page } from './Layout';
import { supplies } from './Supplies';

/** 每种货币使用原页面各自的弹窗、来源和操作。演武场独立保留回调诊断钱包。 */
export class Currency {
  private amount!: Label;
  private hint?: Label;
  private watch?: Label;
  private quantity?: EditBox;
  private price?: Label;
  private buy?: Label;
  private count = 1;

  /** @param p 当前页面。@param video 共用的激励视频适配器。@param close 释放弹层互斥锁。
   * @param kind 铜钱、红玉或券。 */
  constructor(private readonly p: Page, private readonly video: RewardedVideo, close: () => void,
    private readonly kind: number) {
    const { body, dismiss, cy } = sheet(p, p.root, 'WalletDialog', ['gold','ruby','ticket'][kind], () => {
      this.video.leave(); close();
    });
    const daily = () => { dismiss(); supplies(p); };
    this.amount = title(body, 'Balance', '', 24, cy - (kind === 2 ? 438 : 450), 28, crimson, 135);
    if (kind === 0) tap(body,'Go',0,cy-574,245,64,() => { dismiss(); p.navigate(4); });
    else if (kind === 1) {
      this.hint = textAt(body,'Notice','',0,cy-495,16,brown,320);
      tap(body,'Daily',0,cy-541,256,58,daily);
      this.watch = key(p,body,'Watch','看广告',0,cy-605,256,58,() => video.activate());
    } else {
      const field = plate(body,'Order',106,50,cy-500,new Color(255,247,224),8);
      field.setPosition(-45,cy-500);
      const box = this.quantity = field.addComponent(EditBox);
      const number = title(field,'Number','1',0,0,22,brown);
      number.horizontalAlign = Label.HorizontalAlign.CENTER;
      box.textLabel = number;
      box.inputMode = EditBox.InputMode.NUMERIC;
      box.maxLength = -1;
      const adjust = (value: number) => {
        this.count = Math.min(ticketLimit(p.s), Math.max(1, value));
        this.refresh();
      };
      // 同 HTML 的 ticketCount。非法输入必须保留原文，失焦时不能偷偷改成另一笔可成交的订单。
      const update = () => {
        const text = box.string.trim();
        this.count = /^\d+$/.test(text) ? Number(text) : NaN;
        this.quote();
      };
      field.on(EditBox.EventType.EDITING_DID_ENDED, update);
      field.on(EditBox.EventType.TEXT_CHANGED, update);
      tap(body,'Minus',-129,cy-499,54,54,() => { if (this.count > 1) adjust(this.count-1); });
      tap(body,'Plus',40,cy-499,54,54,() => {
        if (!(this.count >= ticketLimit(p.s))) adjust((this.count || 0)+1);
      });
      tap(body,'Max',114,cy-499,84,51,() => adjust(ticketLimit(p.s)));
      this.price = title(body,'Price','',0,cy-547,19,brown,306);
      tap(body,'Daily',-94,cy-604,122,58,daily);
      this.buy = key(p,body,'Exchange','',64,cy-604,183,58,() => {
        const count = this.count;
        if (ticketCost(p.s, count) === null) return;
        if (p.confirm({ type:'exchange', count })) {
          adjust(1);
          p.toast('获得抽卡券 ×' + count.toLocaleString('en-US'));
        }
      });
    }
    this.refresh();
  }

  /** @returns 无。输入变化只更新标价，不提前扣款。 */
  private quote() {
    if (!this.price || !this.buy) return;
    const limit = ticketLimit(this.p.s), cost = ticketCost(this.p.s, this.count);
    this.price.string = '单价 ◆ ' + ticketPrice + '     合计 ◆ ' + (cost === null ? '—' : cost.toLocaleString('en-US'));
    this.buy.string = !limit ? '红玉不足' : this.count > limit ?
      (limit >= 10000 ? '超出上限' : '最多 ' + limit.toLocaleString('en-US') + ' 张') :
      cost === null ? '请输入正整数' : this.count >= 10000 ? '确认兑换' :
      '兑换 ' + this.count.toLocaleString('en-US') + ' 张';
  }

  /** @returns 无。按当前有效进度显示余额，无广告位不展示可点击的发奖按钮。 */
  refresh() {
    const { p } = this;
    const { phase, message, rubies } = this.video.snapshot();
    this.amount.string = [p.s.gold,rubies ?? p.s.rubies,p.s.tickets][this.kind].toLocaleString('en-US');
    if (this.quantity) {
      this.quantity.enabled = ticketLimit(p.s) > 0;
      if (!this.quantity.enabled) this.count = 0;
      this.quantity.string = String(this.count);
    }
    this.quote();
    if (this.hint && this.watch) {
      this.hint.string = phase === 'disabled' ? '每日补给可领取 100 红玉。' : message;
      this.watch.node.parent!.active = ['ready','pending','blocked','unavailable'].includes(phase);
      this.watch.string = phase === 'pending' ? '重新入账' : phase === 'unavailable' ? '重新加载广告' :
        phase === 'blocked' ? '重新检查存储' : '看广告';
    }
  }
}
