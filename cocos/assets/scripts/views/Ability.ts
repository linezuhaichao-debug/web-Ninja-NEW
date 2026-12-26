import { Color, Label, Node, UITransform } from 'cc';
import { alignCaption, node, paper, plate } from '../arena/Controls';
import { heroes, names, petInfo } from '../domain/Catalog';
import { skillFactor } from '../domain/battle/Damage';
import { finisher, slotSkill } from '../domain/battle/Reels';
import { skill } from './Artwork';
import { tap, textAt } from './Layout';
import type { Page } from './Layout';
import { brown, part, sheet, title } from './Skin';

/** 觉醒附加效果按角色编号查找，治疗倍率为普通治疗的 3.4 倍。 */
const finisherExtras: Record<number, string> = {
  1: '为全队每人恢复相当于雪樱攻击力 425% 的生命。',
  2: '全队减伤 65%，持续 5 秒。',
  3: '全体敌人受到的伤害提高 45%，持续 6 秒，本次攻击也生效。',
  4: '对生命不高于一半的目标，伤害提高至攻击力的 560%。',
  5: '全队攻击提高 35%，持续 6 秒，本次攻击也生效。',
  9: '冰封全体敌人 4.5 秒。',
  10: '为全队每人恢复相当于蛙仙威力 340% 的生命。',
  11: '获得 55 点查克拉。',
};

/**
 * @param {number} id 角色编号。@param {boolean} big 是否查看觉醒技。
 * @returns {string} 图鉴与战斗暂停页共用的基础效果，不计入本局秘卷和临时增益。
 */
export function abilityEffect(id: number, big: boolean) {
  if (!big) return id < 6 ? heroes[id][3] : petInfo(id)[2];
  const stat = id < 6 ? '攻击力' : '威力';
  const rate = Math.round(100 * skillFactor(id, true));
  return `对全体敌人造成${stat} ${rate}% 的伤害。${finisherExtras[id] || ''}`;
}

/**
 * @param p 页面。@param root 图鉴或弹窗。@param id 角色编号。@param y 技能行中心。
 * @param choose 点选技能。@param width 两张卡共用的纸面宽度。@param lift 仅用于卡片内容的垂直像素对齐。@returns 更新选中框的函数，保留原来的两个触摸节点。
 */
export function abilityCards(p: Page, root: Node, id: number, y: number, choose: (big: boolean) => void,width=317,lift=0) {
  // 同 profile.css 的两列网格和内边距。图标占内容区的 42%，卡片高度跟随正方形图标。
  const gap=.38*9.75, w=(width-gap)/2,icon=(w-12.87)*.42,h=icon+17.55;
  const x=8+(icon-w)/2,caption=1.56+icon/2;
  const frames = [false,true].map((big,i) => {
    const target=tap(root,big?'Awaken':'Skill',(i-.5)*(w+gap),y,w,h,()=>choose(big));
    const cell=lift?node(target,'Art',0,lift):target;
    part(p,cell,'skillPlate',0,0,w-3,h-2);
    const selected=part(p,cell,'activeSkill',0,-6.5).node;
    selected.active=false;
    p.art.pic(cell,skill(id,big),x,0,icon,icon);
    p.art.pic(cell,'detail.skillFrame',x,0,icon*1.06,icon*1.06);
    part(p,cell,'skillTag'+i,caption,12);
    alignCaption(title(cell,'Title',big?finisher(id):slotSkill(id),caption,-14,1.91*9.75,brown,80));
    return selected;
  });
  return (big: boolean) => { frames[0].active=!big; frames[1].active=big; };
}

/**
 * @param p 当前会话。@param parent 详情页或暂停遮罩。@param id 点击行的角色。@param big 初始招式。
 * @returns 无。保留底层列表的停表和滚动状态。切换时只更新本层，不改变队伍和图鉴选中项。
 */
export function inspectAbility(p: Page, parent: Node, id: number, big: boolean) {
  const { body } = sheet(p,parent,'Ability','technique');
  title(body,'Title',names[id]+'的招式',0,132,30,paper,207);
  const trigger=title(body,'Trigger','',0,-31,19,brown,315);
  plate(body,'Line',317,1,-47,new Color(171,124,78));
  const effect=textAt(body,'Text','',0,-57,16,brown,307);
  effect.horizontalAlign=Label.HorizontalAlign.LEFT;
  effect.isBold=false;
  effect.node.getComponent(UITransform)!.setAnchorPoint(.5,1);
  function choose(special: boolean) {
    select(special);
    trigger.string=special?'三连时施放，战场时间暂停':'非三连时，按转盘顺序施放';
    effect.string=abilityEffect(id,special);
  }
  // accountSheet 的正文水平扣除两侧 3.33rem。两行整体居中时用说明行和间距确定技能行中线。
  const rem=9.75, width=(39.33-2*3.33)*rem;
  const center=(10.25+1.95-(12.1-8.3))*rem/2;
  const select=abilityCards(p,body,id,center,choose,width);
  choose(big);
}
