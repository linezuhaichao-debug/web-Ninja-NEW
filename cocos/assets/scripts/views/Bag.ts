import { Color, EventTouch, Mask, Node, screen, tween, UITransform } from 'cc';
import { ink, label, node, paper, plate } from '../arena/Controls';
import { ids, names, quality } from '../domain/Catalog';
import { gearGroups, growthHints } from '../domain/Growth';
import type { Page } from './Layout';
import { tap, textAt } from './Layout';
import { brown, crimson, dockHeight, dot, part, scroll, title } from './Skin';
import { icon } from './Artwork';
import { train } from './Forge';

import { gearIcon, stacks } from './GearArt';

/**
 * @param box 独立货架。@param current 当前页。@param pages 总页数。@param turn 翻动一页。
 * @param slide 当前货架跟随手指的横向位移。@returns 无。原版仅箭头可循环，横滑停在首尾。
 * Creator 把格子外松手变为 TOUCH_CANCEL，
 * 因此只在确认横滑后临时扩张格子热区，保留真实松手与系统取消的区别。
 */
function bindShelfSwipe(box: Node, current: number, pages: number, turn: (by: number) => void,
  slide: (distance: number) => void): void {
  if (pages < 2) return;
  let drag: { id: number; area: UITransform; w: number; h: number; captured: boolean; time: number } | undefined;
  box.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
    const id = e.getID(), target = e.target as Node;
    if (drag || id == null || target.name === 'Prev' || target.name === 'Next') return;
    const area = target.getComponent(UITransform)!;
    drag = { id, area, w: area.width, h: area.height, captured: false, time: Date.now() };
  }, box, true);
  box.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
    if (!drag || drag.id !== e.getID()) return;
    const delta = e.getUILocation().subtract(e.getUIStartLocation());
    if (!drag.captured) {
      if (Math.abs(delta.x) <= Math.max(10, Math.abs(delta.y))) return;
      drag.captured = true;
      drag.area.setContentSize(780, 1560);
    }
    slide(Math.max(current===pages-1?0:-368,Math.min(current===0?0:368,delta.x)));
  }, box, true);
  const release = (e: EventTouch) => {
    if (!drag || drag.id !== e.getID()) return;
    const point = drag;
    drag = undefined;
    if (!point.captured) return;
    point.area.setContentSize(point.w, point.h);
    e.propagationStopped = true;
    if (e.type === Node.EventType.TOUCH_CANCEL) { slide(0); return; }
    const distance = e.getUILocation().x - e.getUIStartLocation().x;
    const by = distance < 0 ? 1 : -1;
    const speed = Math.abs(distance) / Math.max(1, Date.now() - point.time);
    const snap = Math.abs(distance) >= 184 || (Math.abs(distance) >= 28 && speed >= .35);
    turn(snap && current + by >= 0 && current + by < pages ? by : 0);
  };
  box.on(Node.EventType.TOUCH_END, release, box, true);
  box.on(Node.EventType.TOUCH_CANCEL, release, box, true);
}

/** @param p 背包。@param layer 页签。@param size 纸张高度。@param lift 底纸的像素对齐量。@returns 无。按角色顺序仅列已有碎片。 */
function materials(p: Page, layer: Node, size: number, lift:number) {
  // Web 纸页顶部和底梁分别留出 13.905rem、3.46rem。标题、票签不参与列表滚动。
  part(p,layer,'book',0,lift-size/2-74,390,size+176);
  const shards=ids.slice(0,2).map(pool=>pool.filter(id=>(p.s.roster[id]||p.s.pets[id])?.shards));
  const columns=[2,4,2], rowHeights=[63,105,63];
  const groups=[[-1,-2],...shards];
  const heights=groups.map((pool,i)=>{
    const rows=Math.max(1,Math.ceil(pool.length/columns[i]));
    return 37+rows*rowHeights[i]+(rows-1)*8;
  });
  const minimum=heights.reduce((a,b)=>a+b,0);
  const padding=Math.max(0,(size-minimum)/3);
  const {content}=scroll(layer,'MaterialsBody',0,lift-135.6-size/2,318,size,minimum);
  let y=0;
  groups.forEach((pool,i)=>{
    const height=heights[i]+padding;
    p.art.pic(content,'trim.slate',-87,y-14.5,128,29);
    title(content,'Label',['养成材料','忍者碎片','通灵兽碎片'][i],-87,y-14.5,17,paper);
    plate(content,'Line',171,1,y-14.5,new Color(171,124,78,153)).setPosition(63,y-14.5);
    if (!pool.length) title(content,'Empty','暂无碎片',0,y-62,17,brown);
    pool.forEach((id,j)=>{
      const hero=i===1;
      const x=hero?(j%4-1.5)*79.5:j%2*163-125;
      const cy=y-64-padding/2-Math.floor(j/columns[i])*(rowHeights[i]+8);
      const qty=i?(p.s.roster[id]||p.s.pets[id]).shards:j?p.s.stones:p.s.scrolls;
      if (i) {
        // 与原版 shardSquare 共用忍具品质方框，碎片肖像内缩到 53 像素。
        part(p,content,'frame'+quality[id],x,cy,63,63);
        p.art.pic(content,icon(id),x,cy,53,53);
        p.art.pic(content,'art.stamp',x-21,cy-22,24,24);
      } else part(p,content,j?'stone':'scroll',x,cy,63,63);
      title(content,'Name',i?names[id]+'碎片':j?'强化石':'修行卷轴',hero?x:x+78,hero?cy-44:cy+10,15.5,brown,hero?79:86);
      const tx=hero?x:x+78, ty=hero?cy-64:cy-10;
      const count='×'+qty;
      textAt(content,'Count',count,tx,ty,17.4,crimson);
      const len=(hero?35:38)-count.length*5.5-3;
      if (len>=5) for (const side of [-1,1]) {
        const edge=tx+side*(count.length*5.5+5);
        const tint=new Color(171,124,78,165);
        const tip=plate(content,'Tip',3.5,3.5,ty,tint);
        tip.setPosition(edge,ty); tip.setRotationFromEuler(0,0,45);
        plate(content,'Rule',len,1,ty,tint).setPosition(edge+side*len/2,ty);
      }
    });
    y-=height;
  });
}

/** @param p 背包页。@returns 无。上、下两层分别支持横滑、循环翻页和养成后的重新定位。 */
export function inventory(p: Page): void {
  let shelf: Node | undefined;
  const starts = [0,0];
  const draw = (mat: boolean) => {
    if (shelf) { shelf.active=false; shelf.destroy(); }
    const room = p.top-p.bottom-dockHeight(p);
    const rem = 390/40, px=390*screen.devicePixelRatio/Math.max(1,screen.windowSize.width);
    // 浏览器分开布局页头、货架定位和行高，各自落在 1/64 CSS 像素的布局网格上。
    const css=(value:number)=>Math.floor(value/px*64)*px/64;
    const header=css(6.48*rem);
    const layer = shelf = node(p.root,'Bag',0,p.top-header);
    // 图集裁切时页头以整数设计像素为界。短屏纸面下沿再收四分之一像素，横滑架和按钮用未取整坐标。
    const trim=header-Math.round(header);
    const lift=trim+(p.height*18<p.width*35?px/4:0);
    const hints = growthHints(p.s);
    const height = room - 21.59*rem;
    if (mat) materials(p,layer,room-232,lift);
    else {
      part(p,layer,'rack',0,lift-132-height/2,380,height-5);
      const groups = gearGroups(p.s);
      const { equips } = p.s;
      groups.equipped.sort((a,b)=>equips[a].owner!-equips[b].owner! || equips[a].kind-equips[b].kind);
      const rows=[groups.equipped,groups.idle].map(list=>stacks(p,list));
      // 对应 ui/inventory.css 的 --step、--headroom 与 --center。任一架需要翻页就为两行留出箭头。
      const headroom=rows.some(entries=>entries.length>3)?Math.max(40*px,3.62*rem):2.86*rem;
      const h=css(height/2);
      const size=Math.min(11.296*rem,(h-headroom-2.25*rem)*.782);
      const center=Math.max(h/2-.02*rem,headroom+size*.629);
      rows.forEach((entries,row) => {
        const pages=Math.ceil(entries.length/3);
        const current=starts[row]=Math.max(0,Math.min(starts[row],pages-1));
        const box=node(layer,row?'Idle':'Worn',0,-css(13.445*rem)-row*h-center-.042*size);
        if (pages>1) {
          box.getComponent(UITransform)!.setContentSize(368,h+64);
          box.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT;
        }
        tap(box,'Drag',0,0,368,h-5);
        if (!entries.length) title(box,'Empty','暂无忍具',0,-10,17,brown);
        const cells:{item:Node;x:number}[]=[];
        const renderPage=(page:number,offset:number)=>entries.slice(page*3,page*3+3).forEach(({id,count},i,list) => {
          const x=(i-(list.length-1)/2)*11.74*rem+offset;
          const cell=offset ? node(box,'Preview',x,0) : tap(box,'Gear'+id,x,0,size,size*1.27,() => train(p,layer,id,()=>{
            const updated=gearGroups(p.s);
            const sorted=stacks(p,row?updated.idle:updated.equipped);
            const item=equips[id];
            const k=sorted.findIndex(g=>g.id===id || (row && item && equips[g.id].kind===item.kind &&
              equips[g.id].star===item.star && equips[g.id].lv===item.lv));
            if (k>=0) starts[row]=Math.floor(k/3);
            draw(false);
          }));
          cells.push({item:cell,x});
          const name=plate(cell,'Name',size*.95,.99*size,-.14*size,new Color(41,27,44),10);
          title(name,'Title',names[equips[id].kind],0,-.317*size,Math.max(14,Math.min(17.35,size*.174)),paper,size-4);
          gearIcon(p,cell,id,0,size*.135,size,true);
          if (hints.gear.has(id)) dot(p,cell,size*.5-8,size*.665-8);
          if (count>1) {
            const badge=plate(cell,'Badge',43,21,0,ink,7);
            badge.setPosition(size/2-13,-9); label(badge,'Count','×'+count,0,14,paper);
          }
        });
        renderPage(current,0);
        // 仅在拖动时生成相邻页，预览格不接收触摸。静止时仍只挂载当前三个可交互实例。
        let offset=0, preview=0, moving=false;
        const slide=(dx:number)=>{
          const side=Math.sign(-dx);
          if (preview!==side) {
            for (const {item} of cells.splice(Math.min(3,entries.length-current*3))) item.destroy();
            if (side) renderPage((current+pages+side)%pages,side*368);
            preview=side;
          }
          offset=dx;
          for (const {item,x} of cells) item.setPosition(x+dx,0);
        };
        const turn=(by:number)=>{
          // 迅速连点上下页时按目标页继续计数，不丢第二次点击。
          starts[row]=(starts[row]+pages+by)%pages;
          if (moving) return draw(false);
          moving=true;
          const finish=()=>{
            if (!box.isValid || !box.activeInHierarchy) return;
            moving=false;
            if (!by) return slide(0);
            draw(false);
          };
          if (typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
          const from=offset;
          tween(box).to(.19,{}, {onUpdate:(_,t=0)=>slide(from+(-by*368-from)*(1-(1-t)**3))}).call(finish).start();
        };
        bindShelfSwipe(box,current,pages,turn,slide);
        if (pages>1) for (const side of [-1,1]) {
          // 层内的翻页箭头从左右檐内缩，短屏仍保留 44 CSS 像素高度。
          const arrowX=(20-.37-1.39-5.8/2)*rem;
          const arrowH=Math.max(44*px,3.62*rem);
          const arrowY=Math.min(0,headroom-44*px)+arrowH/2;
          const button=tap(box,side<0?'Prev':'Next',side*arrowX,center+.042*size-arrowY,5.8*rem,arrowH,()=>turn(side));
          p.art.pic(button,'mark.chevron',0,-2.7,19.5,19.5).node.setScale(side,1,1);
        }
      });
    }
    part(p,layer,mat?'materialTitle':'bagTitle',0,trim-45);
    part(p,layer,mat?'materialTabs':'filters',0,trim-102);
    if (hints.gear.size) dot(p,layer,-12,trim-85);
    const tabX=(15.26+.3)*rem/2, tabY=-(7.7+5.48/2)*rem;
    tap(layer,'Gear',-tabX,tabY,15.26*rem,5.48*rem,()=>draw(false));
    tap(layer,'Materials',tabX,tabY,15.26*rem,5.48*rem,()=>draw(true));
  };
  draw(false);
}
