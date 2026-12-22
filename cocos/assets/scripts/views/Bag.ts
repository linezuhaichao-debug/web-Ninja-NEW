import { EventTouch, Node } from 'cc';
import { ink, label, node, paper, plate } from '../arena/Controls';
import { ids, names } from '../domain/Catalog';
import { gearGroups, growthHints } from '../domain/Growth';
import type { Page } from './Layout';
import { tap, textAt } from './Layout';
import { brown, crimson, dockHeight, dot, face, part, scroll, title } from './Skin';
import { train } from './Forge';

import { gearIcon, stacks } from './GearArt';

/** @param p 背包。@param layer 页签。@param size 纸张高度。@returns 无。按角色顺序仅列已有碎片。 */
function materials(p: Page, layer: Node, size: number) {
  // Web 纸页顶部和底梁分别留出 13.905rem、3.46rem。标题、票签不参与列表滚动。
  part(p,layer,'book',0,-size/2-74,390,size+176);
  const shards=ids.slice(0,2).map(pool=>pool.filter(id=>(p.s.roster[id]||p.s.pets[id])?.shards));
  const columns=[2,4,2], rowHeights=[63,105,63];
  const groups=[[-1,-2],...shards];
  const heights=groups.map((pool,i)=>{
    const rows=Math.max(1,Math.ceil(pool.length/columns[i]));
    return 37+rows*rowHeights[i]+(rows-1)*8;
  });
  const minimum=heights.reduce((a,b)=>a+b,0);
  const padding=Math.max(0,(size-minimum)/3);
  const {content}=scroll(layer,'MaterialsBody',0,-135.6-size/2,318,size,minimum);
  let y=0;
  groups.forEach((pool,i)=>{
    const height=heights[i]+padding;
    p.art.pic(content,'trim.slate',-87,y-14.5,128,29);
    title(content,'Label',['养成材料','忍者碎片','通灵兽碎片'][i],-87,y-14.5,17,paper);
    plate(content,'Line',171,1,y-14.5,brown).setPosition(63,y-14.5);
    if (!pool.length) title(content,'Empty','暂无碎片',0,y-62,17,brown);
    pool.forEach((id,j)=>{
      const hero=i===1;
      const x=hero?(j%4-1.5)*79.5:j%2*163-125;
      const cy=y-64-padding/2-Math.floor(j/columns[i])*(rowHeights[i]+8);
      const qty=i?(p.s.roster[id]||p.s.pets[id]).shards:j?p.s.stones:p.s.scrolls;
      if (i) {
        face(p,content,id,x,cy,63);
        p.art.pic(content,'art.stamp',x-21,cy-22,24,24);
      } else part(p,content,j?'stone':'scroll',x,cy,63,63);
      title(content,'Name',i?names[id]+'碎片':j?'强化石':'修行卷轴',hero?x:x+78,hero?cy-44:cy+9,15,brown,hero?79:86);
      textAt(content,'Count','×'+qty,hero?x:x+78,hero?cy-63:cy-11,18,crimson);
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
    const layer = shelf = node(p.root,'Bag',0,p.top-63);
    const hints = growthHints(p.s);
    const height = room - 210;
    if (mat) materials(p,layer,room-232);
    else {
      part(p,layer,'rack',0,-132-height/2,380,height-5);
      const groups = gearGroups(p.s);
      const { equips } = p.s;
      groups.equipped.sort((a,b)=>equips[a].owner!-equips[b].owner! || equips[a].kind-equips[b].kind);
      [groups.equipped,groups.idle].forEach((list,row) => {
        const h=height/2, entries=stacks(p,list), size=Math.min(110,h-50);
        const pages=Math.ceil(entries.length/3);
        const current=starts[row]=Math.max(0,Math.min(starts[row],pages-1));
        const box=node(layer,row?'Idle':'Worn',0,-136-h*(row+0.5));
        const turn=(by:number)=>{ starts[row]=(current+pages+by)%pages; draw(false); };
        let start = 0;
        const moved=(event:EventTouch)=>event.getUILocation().x-start;
        box.on(Node.EventType.TOUCH_START,(event:EventTouch)=>{ start=event.getUILocation().x; },box,true);
        box.on(Node.EventType.TOUCH_END,(event:EventTouch)=>{
          if (pages>1 && Math.abs(moved(event))>28) {
            event.propagationStopped=true; turn(moved(event)<0?1:-1);
          }
        },box,true);
        tap(box,'Drag',0,0,368,h-5);
        if (!list.length) title(box,'Empty','暂无忍具',0,-10,17,brown);
        entries.slice(current*3,current*3+3).forEach(({id,count},i) => {
          const cell=tap(box,'Gear'+id,(i-1)*116,0,112,size+29,() => train(p,layer,id,()=>{
            const updated=gearGroups(p.s);
            const sorted=stacks(p,row?updated.idle:updated.equipped);
            const item=equips[id];
            const k=sorted.findIndex(g=>g.id===id || (row && item && equips[g.id].kind===item.kind &&
              equips[g.id].star===item.star && equips[g.id].lv===item.lv));
            if (k>=0) starts[row]=Math.floor(k/3);
            draw(false);
          }));
          const name=plate(cell,'Name',size,43,-size/2+5,ink,10);
          title(name,'Title',names[equips[id].kind],0,-7,Math.min(18,size/5.6),paper,size-4);
          gearIcon(p,cell,id,0,15,size,true);
          if (hints.gear.has(id)) dot(p,cell,size*0.45,size/2+10);
          if (count>1) {
            const badge=plate(cell,'Badge',43,21,0,ink,7);
            badge.setPosition(size/2-13,-9); label(badge,'Count','×'+count,0,14,paper);
          }
        });
        if (pages>1) for (const side of [-1,1]) {
          const button=tap(box,side<0?'Prev':'Next',side*117,h/2-24,63,46,()=>turn(side));
          title(button,'Arrow',side<0?'◀':'▶',0,0,23,crimson);
        }
      });
    }
    part(p,layer,mat?'materialTitle':'bagTitle',0,-45);
    part(p,layer,mat?'materialTabs':'filters',0,-102);
    if (hints.gear.size) dot(p,layer,-12,-85);
    tap(layer,'Gear',-75,-102,149,53,()=>draw(false));
    tap(layer,'Materials',75,-102,149,53,()=>draw(true));
  };
  draw(false);
}
