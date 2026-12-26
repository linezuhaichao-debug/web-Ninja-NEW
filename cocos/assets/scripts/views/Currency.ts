import { EditBox, Label, Node, Sprite, UITransform, UIOpacity } from 'cc';
import { node, plate } from '../arena/Controls';
import { ticketCost, ticketLimit, ticketPrice } from '../domain/Economy';
import { RewardedVideo } from '../platform/RewardedVideo';
import { sheet, key, title, crimson, brown } from './Skin';
import { tap, textAt, wine } from './Layout';
import type { Page } from './Layout';
import { supplies } from './Supplies';

/** 每种货币使用原页面各自的弹窗、来源和操作。演武场独立保留回调诊断钱包。 */
export class Currency {
  private amount!: Label;
  private wide?: Node;
  private hint?: Label;
  private watch?: Label;
  private quantity?: EditBox;
  private price?: Label;
  private buy?: Label;
  private decrease?: Sprite;
  private increase?: Sprite;
  private maximum?: Sprite;
  private count = 1;
  private layoutOrder?: (large:boolean,total:string) => void;

  /** @param p 当前页面。@param video 共用的激励视频适配器。@param close 释放弹层互斥锁。
   * @param kind 铜钱、红玉或券。 */
  constructor(private readonly p: Page, private readonly video: RewardedVideo, close: () => void,
    private readonly kind: number) {
    const { body, dismiss, cy } = sheet(p, p.root, 'WalletDialog', ['gold','ruby','ticket'][kind], () => {
      this.video.leave(); close();
    });
    const daily = () => { dismiss(); supplies(p); };
    // 原版余额使用 2.67rem 的 MoonDigits 粗体，字形已包含笔画粗细，禁止再次合成粗体。
    // 数字的可见基线和纸签中心有一至两个设计像素的差，三种余额共用相同的数字宽度。
    this.amount = title(body, 'Balance', '', 24.5, cy - (kind === 2 ? 440 : 451), 26, wine, 135);
    this.amount.isBold=false;
    if (kind === 0) tap(body,'Go',0,cy-573.85,245,65,() => { dismiss(); p.navigate(4); });
    else if (kind === 1) {
      this.hint = textAt(body,'Notice','',0,cy-495,16,brown,326);
      tap(body,'Daily',0,cy-541,256,58,daily);
      this.watch = key(p,body,'Watch','看广告',0,cy-605,256,58,() => video.activate(),'trim.yellow');
    } else {
      const field = node(body,'Order',-45,cy-499.5);
      field.getComponent(UITransform)!.setContentSize(106,53);
      const inset=p.art.pic(field,'trim.ticket',0,0,106,53);
      const box = this.quantity = field.addComponent(EditBox);
      const number = textAt(field,'Number','1',0,-6,25,brown);
      number.isBold=false;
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
      // 两个铜牌共享同一底图，禁用时保留原位置，直接读取当前报价。
      const step = (delta:number) => {
        const cell=tap(body,delta>0?'Plus':'Minus',delta>0?40:-129,cy-499,54,54,()=>{
          const limit=ticketLimit(p.s);
          if (!limit || (delta>0 ? this.count>=limit : !(this.count>1))) return;
          adjust((this.count || 0)+delta);
        });
        cell.addComponent(UIOpacity);
        const token = p.art.pic(cell,'art.token',0,0,49);
        plate(cell,'Dash',21,5,0,brown,1.5);
        if (delta>0) plate(cell,'Stem',5,21,0,brown,1.5);
        return token;
      };
      this.decrease=step(-1);
      this.increase=step(1);
      const max=key(p,body,'Max','最大',114,cy-499,84,51,()=>{
        const limit=ticketLimit(p.s);
        if (limit && limit!==this.count) adjust(limit);
      },'mid.sky');
      const maxButton=max.node.parent!;
      maxButton.addComponent(UIOpacity);
      this.maximum=maxButton.children[0].getComponent(Sprite)!;
      const unit=node(body,'UnitPrice'), total=node(body,'TotalPrice');
      for (const row of [unit,total]) {
        textAt(row,'Label',row===total?'合计':'单价',-48,0,17.5,brown);
        p.art.pic(row,'money.ruby',-15,0,26,26);
      }
      const each=textAt(unit,'Unit',String(ticketPrice),19,-1,21,brown);
      const sum=this.price=textAt(total,'Price','',19,-1,21,wine);
      each.isBold=sum.isBold=false;
      const supply=tap(body,'Daily',-94,cy-604,122,58,daily);
      this.buy = key(p,body,'Exchange','',64,cy-604,183,58,() => {
        const count = this.count;
        if (ticketCost(p.s, count) === null) return;
        if (p.confirm({ type:'exchange', count })) {
          adjust(1);
          p.toast('获得抽卡券 ×' + count.toLocaleString('en-US'));
        }
      },'art.sun');
      this.buy.fontSize=22;
      // largeOrder 只由当前库存上限决定。输入或删除数字不挪动热区，兑换后若余额跨过阈值则立即恢复横排。
      this.layoutOrder=(large,amount)=>{
        const y=cy-(large?489:499), width=large?195:106;
        field.setPosition(large?0:-44.5,y);
        field.getComponent(UITransform)!.setContentSize(width,53);
        inset.node.getComponent(UITransform)!.width=width;
        number.fontSize=large?18.5:25;
        this.decrease!.node.parent!.setPosition(-129,y);
        this.increase!.node.parent!.setPosition(large?129:40,y);
        maxButton.setPosition(large?129:114,large?cy-546:y);
        maxButton.getComponent(UITransform)!.width=large?54:84;
        this.maximum!.node.getComponent(UITransform)!.width=large?54:84;
        max.fontSize=large?17:20;
        // 按数字与分组符分别计算报价总宽，使两组以整行为中心，红玉图标不受金额长度影响。
        const digits=amount.replace(/,/g,'').length;
        const w=digits*(large?10:12.3)+(amount.length-digits)*(large?6:8);
        const mid=(66+w)/2-66;
        each.fontSize=sum.fontSize=large?17:21;
        each.node.setPosition(large?17:20,-1);
        sum.node.setPosition(w/2+2,-1);
        if (large) {
          unit.setPosition(-11,cy-533);
          total.setPosition(-29-mid,cy-559);
        } else {
          unit.setPosition(-29-w/2,cy-547.5);
          total.setPosition(76-(w-37)/2,cy-547.5);
        }
        const buttons=cy-(large?607:604);
        supply.setPosition(-94,buttons);
        this.buy!.node.parent!.setPosition(63.4,buttons);
      };
    }
    this.refresh();
  }

  /** @returns 无。输入变化只更新标价，不提前扣款。 */
  private quote() {
    if (!this.price || !this.buy) return;
    const limit = ticketLimit(this.p.s), cost = ticketCost(this.p.s, this.count);
    this.price.string = cost === null ? '—' : cost.toLocaleString('en-US');
    this.layoutOrder?.(limit>=10000,this.price.string);
    this.buy.node.parent!.children[0].getComponent(Sprite)!.grayscale=cost===null;
    const disable=(skin:Sprite,off:boolean)=>{
      skin.grayscale=off;
      skin.node.parent!.getComponent(UIOpacity)!.opacity=off?148:255;
    };
    disable(this.decrease!,!limit || !(this.count>1));
    disable(this.increase!,!limit || this.count>=limit);
    disable(this.maximum!,!limit || this.count===limit);
    this.quantity!.textLabel!.color=limit>0&&cost===null?crimson:brown;
    this.buy.string = !limit ? '红玉不足' : this.count > limit ?
      (limit >= 10000 ? '超出上限' : '最多 ' + limit.toLocaleString('en-US') + ' 张') :
      cost === null ? '请输入正整数' : this.count >= 10000 ? '确认兑换' :
      '兑换 ' + this.count.toLocaleString('en-US') + ' 张';
  }

  /** @param value 已入账的余额。@returns 无。百万以上的持有栏改用原版宽纸签并保留所有千位分组。 */
  private balance(value:number):void {
    const large=value>=1000000;
    const label=this.amount, body=label.node.parent!;
    if (large&&!this.wide) {
      this.wide=node(body,'WideBalance',0,label.node.position.y+(this.kind===2?2:1));
      this.wide.setSiblingIndex(label.node.getSiblingIndex());
      this.p.art.pic(this.wide,'art.label',0,0,326,49);
      title(this.wide,'Holding','持有',-74,0,15.6);
    }
    label.string=value.toLocaleString('en-US');
    if (this.wide) {
      this.wide.active=large;
      if (large) {
        // 与 .holding.longAmount 的居中弹性布局一致，标题给更长的千分位金额让出空间。
        const digits=String(value).length;
        const width=Math.max(101.5,digits*9.2+(label.string.length-digits)*6);
        this.wide.getChildByName('Holding')!.setPosition(-(width+5.85)/2,0);
      }
    }
    label.fontSize=large?15.6:26;
    label.node.getComponent(UITransform)!.width=large?218:135;
    label.node.setPosition(large?18.5:24.5,label.node.position.y);
  }

  /** @returns 无。按当前有效进度显示余额，无广告位不展示可点击的发奖按钮。 */
  refresh() {
    const { p } = this;
    const { phase, message, rubies } = this.video.snapshot();
    this.balance([p.s.gold,rubies ?? p.s.rubies,p.s.tickets][this.kind]);
    if (this.quantity) {
      this.quantity.enabled = ticketLimit(p.s) > 0;
      if (!this.quantity.enabled) this.count = 0;
      this.quantity.string = String(this.count);
    }
    this.quote();
    if (this.hint && this.watch) {
      this.hint.fontSize = phase === 'disabled' ? 16 : 17;
      this.hint.string = phase === 'disabled' ? '每日补给可领取 100 红玉。' : message;
      this.watch.node.parent!.active = ['ready','pending','blocked','unavailable'].includes(phase);
      this.watch.string = phase === 'pending' ? '重新入账' : phase === 'unavailable' ? '重新加载广告' :
        phase === 'blocked' ? '重新检查存储' : '看广告';
    }
  }
}
