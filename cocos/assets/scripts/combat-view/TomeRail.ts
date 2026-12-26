import { Color, Graphics, Label, Node, Sprite, UIOpacity } from 'cc';
import { gold, ink, node, paper } from '../arena/Controls';
import { scrollBook, SLOT_STAR } from '../domain/battle/BattleConfig';
import type { Fight } from '../domain/battle/Model';
import { seal } from '../views/Artwork';
import { tap, wine } from '../views/Layout';
import type { Page } from '../views/Layout';
import { title } from '../views/Skin';
import { ease } from './Field';

interface Mark { rim:Sprite; icon:Sprite; flash:UIOpacity; tag:Label; last?:string }
const burst=[[0,54],[20,43],[6,25],[29,29],[22,9],[41,22],[55,0],[61,23],[93,4],[79,36],[100,31],[82,52],
  [98,69],[72,68],[74,92],[55,80],[42,100],[34,75],[6,87],[22,62]];

/** @param f 战场。@param marks 本局卷名与上次触发的场景秒。@returns 无。按 HTML tomeEffects.observe 处理同帧多次触发。 */
export function observe(f:Fight,marks:Map<string,number>) {
  const mark=(key?:string)=>{ if(key&&f.scrolls.includes(key)) marks.set(key,f.sceneTime); };
  for(const e of f.events) {
    if(e.type==='awaken') marks.clear();
    if(f.awake) continue;
    if(e.type==='reels') {
      const r=e.result;
      if(r.guaranteed) mark('fortune');
      if(r.raw.includes(SLOT_STAR)) mark('luck');
      if(r.starGain) mark('starlight');
      if(r.refund) mark('rebound');
      if(r.trio) mark('trio');
      if(r.triple) {
        mark('nova');
        if(r.icons[0]===3) mark('pact');
      }
    }
    if(e.type==='summon') mark('pact');
    if(e.type==='break') mark('crush');
    if(e.type==='hit') {
      if(e.kind==='cut') {mark('rush');mark('focus');mark('fire');}
      if(e.kind==='enemy') mark('guard');
      if(e.kind==='link') mark('chain');
      if(e.kind==='storm') mark('storm');
      if(e.kind==='flame'&&!e.tome) mark('flare');
      if(e.crit) mark('crit');
    }
    if(e.type==='hit'||e.type==='heal') mark(e.tome);
    if(e.type==='tome') mark(e.key);
  }
}

/** 独立卷印，青铜底和空位与卷印详情共用原图，触发时只缩放锋芒和卷名。 */
export class TomeRail {
  private readonly marks=new Map<string,number>();
  private readonly seals:Mark[]=[];
  /** @param p 页面。@param deck 转盘底板。@param inspect 跳到对应印章。@param reduced 减动。 */
  constructor(private readonly p:Page, deck:Node,inspect:(section:number)=>void,private readonly reduced:boolean) {
    for(let i=0;i<4;i++) {
      const cell=tap(deck,'Tome'+i,68.25*(i-1.5),i===0||i===3?246.65:252.84,68,50,()=>inspect(4+i));
      cell.setScale(1,1/deck.scale.y,1);
      const flash=node(cell,'Light').addComponent(UIOpacity);
      const g=flash.node.addComponent(Graphics);
      g.fillColor=gold;
      burst.forEach(([x,y],j)=>j?g.lineTo((x-50)*.71,(50-y)*.71):g.moveTo((x-50)*.71,(50-y)*.71));
      g.close();g.fill();
      // 卷印裁切保留了向下偏移的投影。图像相对热区下移，保持按下和查看详情的中心不变。
      const rim=p.art.pic(cell,i===3?'ui.vacantRare':'ui.vacantSeal',0,-1,i===3?59:50,i===3?60:52);
      const icon=p.art.pic(cell,seal(),0,0,38,38);
      const tag=title(cell,'Caption','',0,-20,15,i===3?gold:paper);
      tag.node.angle=5;
      tag.enableOutline=true;tag.outlineColor=i===3?wine:ink;tag.outlineWidth=4;
      this.seals.push({rim,icon,flash,tag});
    }
  }
  /** @param f 当前帧战场。@returns 无。使用与 HTML 完全相同的高亮时长和扩散曲线。 */
  render(f:Fight) {
    observe(f,this.marks);
    this.seals.forEach((cell,i)=>{
      const key=f.scrolls[i],{rim,icon,flash,tag}=cell;
      if(cell.last!==key) {
        cell.last=key;
        rim.spriteFrame=this.p.art.get('ui.'+(key?'active':'vacant')+(i===3?'Rare':'Seal'));
        icon.node.active=!!key;
        icon.spriteFrame=this.p.art.get(seal(key));
        tag.string=key?scrollBook[key][1]:'';
      }
      if(!key) icon.node.active=false;
      const t=f.sceneTime-(this.marks.get(key)??-10);
      const duration=i===3?.78:['rush','focus','fire'].includes(key)?.36:.65;
      flash.node.active=tag.node.active=!!key&&t<duration&&!f.awake&&!f.transition;
      if(!flash.node.active) return;
      const scale=this.reduced?1:.78+.35*ease(t,0,.22);
      const alpha=this.reduced?255:Math.round(255*(1-ease(t,duration*.55,duration)));
      flash.node.setScale(scale,scale,1);
      flash.opacity=alpha;
      const tint=i===3?gold:paper;
      tag.color=new Color(tint.r,tint.g,tint.b,alpha);
    });
  }
}
