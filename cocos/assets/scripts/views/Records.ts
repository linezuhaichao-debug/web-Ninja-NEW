import { Color, Graphics, Node, Rect, Sprite, SpriteFrame, UITransform } from 'cc';
import { gold, ink, node, plate, paper } from '../arena/Controls';
import { names, quality } from '../domain/Catalog';
import type { DrawResult } from '../domain/Progress';
import { lines } from '../domain/Summon';
import type { Page } from './Layout';
import { tap, textAt } from './Layout';
import { icon, symbolKeys } from './Artwork';
import { brown, crimson, face, part, scroll, sheet, title } from './Skin';

/**
 * @param p 页面。@param body 纸面。@param style 账本皮肤。@param cy 长屏中心。
 * @returns 纸内坐标原点和短屏缩减高度。保留上下装饰原比例，只伸缩纸张中段。
 */
function paperSize(p: Page, body: Node, style: 'log' | 'miss' | 'win', cy: number) {
  const room = p.top - p.bottom;
  const short = room < 735;
  const [, , , h] = p.art.boxes[style];
  const cut = style === 'miss' ? (short ? 17.25 : 0) : 763.1 - room - (short ? (style === 'log' ? 20.87 : 29.93) : 0);
  const top = style === 'miss' ? (short ? 24.5 : 33.5) : style === 'win' ? (short ? 26.5 : 20.5) : 9;
  const outer = body.parent!;
  outer.setScale(1, 1, 1);
  outer.setPosition(0, (p.top + p.bottom) / 2 + top);
  if (Math.abs(cut) > 0.5) {
    const panel = body.getChildByName('ui.' + style)!.getComponent(Sprite)!;
    const frame = panel.spriteFrame!.clone();
    frame.insetTop = style === 'log' ? 190 : 178;
    frame.insetBottom = 81;
    panel.spriteFrame = frame;
    panel.type = Sprite.Type.SLICED;
    panel.node.getComponent(UITransform)!.height = h - cut;
    body.getComponent(UITransform)!.height = h - cut;
    body.once(Node.EventType.NODE_DESTROYED, () => frame.destroy());
  }
  cy -= cut / 2;
  body.getChildByName('Close')?.setPosition(151, cy - 205);
  return { cy, cut };
}

/** @param p 主页。@param root 记录项。@param r 真实盘面。@param x,y 中心。@param side 边长。@returns 无。 */
function mini(p: Page, root: Node, r: DrawResult, x: number, y: number, side: number) {
  const board = node(root,'Board',x,y);
  const cell = side/3;
  const pos = (i: number) => ({ x:(i%3-1)*cell, y:(1-Math.floor(i/3))*cell });
  plate(board,'Rim',side+4,side+4,0,new Color(91,53,36),8);
  plate(board,'Inner',side+2,side+2,0,gold,7);
  const hits = new Set(r.rewards.reduce<number[]>((a,b)=>a.concat(lines[b.line]),[]));
  const bg = new Color(255,241,212), lit = new Color(255,225,134);
  r.board.forEach((type,i) => {
    const {x,y} = pos(i);
    const box = plate(board,'Cell'+i,cell,cell,y,new Color(158,99,52),3);
    box.setPosition(x,y);
    const tile = plate(box,'Paper',cell-2,cell-2,0,hits.has(i)?lit:bg,3);
    p.art.pic(tile,symbolKeys[type],0,0,cell-3,cell-3);
  });
  // 与 winningLines() 相同，先给所有连线描边再统一填色，避免交叉处互相截断。
  const marks = node(board,'Lines').addComponent(Graphics);
  marks.lineCap = Graphics.LineCap.ROUND;
  const ends = new Set<number>(), unit = side / 300;
  for (const [width, color] of [[17.2,ink],[12,new Color(199,75,16)],[8.88,gold],[3.48,new Color(255,249,195)]] as const) {
    marks.lineWidth = width * unit;
    marks.strokeColor = color;
    for (const { line } of r.rewards) {
      const [a,,b] = lines[line], start = pos(a), end = pos(b);
      ends.add(a); ends.add(b);
      marks.moveTo(start.x,start.y); marks.lineTo(end.x,end.y); marks.stroke();
    }
  }
  ends.forEach(i => {
    const {x,y} = pos(i);
    for (const [size,color] of [[10.78,ink],[9.48,new Color(220,70,22)],[4.8,paper]] as const) {
      marks.fillColor = color; marks.circle(x,y,size*unit); marks.fill();
    }
  });
}

/** @param p 页面。@param root 容器。@param id 物品编号。@param first 首次获得。@param x,y 中心。@param w 方格边长。@returns 奖品节点。 */
function prize(p: Page, root: Node, id: number, first: boolean, x: number, y: number, w: number) {
  if (id < 12 && first) return face(p,root,id,x,y,w);
  const tile = node(root,'Award',x,y);
  part(p,tile,'frame'+quality[id],0,0,w,w);
  p.art.pic(tile,icon(id),0,0,w*.85,w*.85);
  if (id < 12) p.art.pic(tile,'art.stamp',-w*.33,-w*.33,w*.375);
  return tile;
}

/** @param body 正文区域。@param w 轨道横坐标。@param top 轨道上缘。@param h 可视高度。@param total 列表总高度。@param list 可滚动内容。@returns 无。 */
function paperTrack(body: Node, w: number, top: number, h: number, total: number, list: ReturnType<typeof scroll>) {
  if (total <= h) return;
  const rail = plate(body,'Track',5,h,top-h/2,new Color(148,83,31,130),2);
  rail.setPosition(w,top-h/2);
  const size = Math.max(23,h*h/total);
  const thumb = plate(rail,'Thumb',7,size,0,new Color(166,50,19),3);
  const update = () => thumb.setPosition(0,(h-size)*(0.5 - Math.max(0, Math.min(1,list.view.getScrollOffset().y/(total-h)))));
  list.view.node.on('scrolling',update);
  update();
}

/** @param p 当前主页。@param r 已入账记录。@param back 来自历史时恢复原滚动位置。@returns 无。 */
export function showDraw(p: Page, r: DrawResult, back?: () => void) {
  const n = r.rewards.length, won = n > 0;
  const skin = won?'win':'miss';
  p.ledger?.(true);
  const frame = sheet(p,p.root,'Result',skin,()=>{
    p.ledger?.(false);
    back?.();
  },false);
  const { body, dismiss } = frame;
  const {cy,cut} = paperSize(p,body,skin,frame.cy);
  if (won) {
    const num = textAt(body,'Lines',String(n),0,cy-243,69,new Color(207,36,25));
    num.enableOutline = true; num.outlineColor = paper; num.outlineWidth = 2;
  }
  const top = cy - (won ? 291 : 320);
  const h = (won ? 367 : 260) - cut;
  const rowHeight = (count: number) => Math.max(h/2 - 47.58, 14 + Math.ceil(count/5)*(count < 3 ? 119 : 104) - 7);
  const length = won ? h/2 + r.rewards.reduce((v,row) => v + 47.58 + rowHeight(row.picks.length),0) : h;
  const list = scroll(body,'Rewards',0,top-h/2,331,h,length);
  const {content} = list;
  part(p,content,'summary',0,-15);
  const draws = r.rewards.reduce((v,row)=>v+row.picks.length,0);
  textAt(content,'Info','消耗'+r.multiple+'张抽卡券　·　共抽取'+draws+'次',0,-15,17,brown);
  mini(p,content,r,0,won?-94:-121,won?116:149);
  if (!n) textAt(content,'Empty','本次未获得奖励',0,-222,18,new Color(112,68,42));
  let y = h/2;
  r.rewards.forEach(({ group, picks }) => {
    const height = rowHeight(picks.length), line = -y - 21.3;
    p.art.pic(content,'recap.divider',0,line,325,3);
    p.art.pic(content,'mark.bar',0,line,245);
    title(content,'Type',['忍者','通灵兽','忍具'][group],-23,line,21,paper);
    textAt(content,'Amount','×'+picks.length,group===1?38:28,line,21,gold);
    const grid = -y - 44.65 - height/2;
    p.art.pic(content,'trim.inset',0,grid,325,height);
    const size = picks.length<3?74:59;
    picks.forEach((item,i) => {
      const per = Math.min(5,picks.length-5*Math.floor(i/5));
      const x = (i%5-(per-1)/2)*(size+3.2);
      const yy = grid - (Math.floor(i/5)-(Math.ceil(picks.length/5)-1)/2)*104 - 1;
      const tile = node(content,'Pick'+i,x,yy);
      const first = 'first' in item && item.first, id = item.id;
      prize(p,tile,id,first,0,19,size);
      const caption = 19 - size/2 - 11;
      textAt(tile,'Name',names[id],0,caption,14,brown);
      if (first) plate(tile,'New',46,18,caption-18,crimson,5);
      textAt(tile,'Result','copy' in item?'入库 +1':first?'新获得':'碎片 +1',0,caption-18,14,first?Color.WHITE:crimson);
    });
    y += 47.58 + height;
  });
  paperTrack(body,162,top+4,h-2,length,list);
  const done = tap(body,'Done',0,cy-(won?690:609)+cut,245,59,dismiss);
  if (back) {
    p.art.pic(done,'art.cta',0,0,245,59);
    title(done,'Back','返回记录',0,1,29,brown);
  }
}

/** @param p 主页。@param multiple 本次倍率。@returns 无。保留原有图解，把会随倍率变化的两行独立渲染。 */
export function odds(p: Page, multiple: number) {
  const { body, dismiss, cy } = sheet(p,p.root,'Odds','odds');
  // 导出的长图按 alpha 紧裁，第一行透明留白同样属于可滚动正文。
  const [,top,,height]=p.art.boxes.chances;
  const list = scroll(body,'Guide',0,cy-492,317,500,top+height);
  const { content, view } = list;
  const id = 'ui.chances0', source = p.art.get(id);
  // 避开切图中的示例数字区域，图解仍能跟随每档倍率，玩家滚动时不会触发召集。
  for (const [y,w,h] of [[0,317,733],[733,113,76],[809,317,291]]) {
    const part = p.art.pic(content,id,(w-317)/2,-top-y-h/2,w,h);
    const crop = new SpriteFrame();
    crop.texture = source.texture;
    crop.rect = new Rect(source.rect.x,source.rect.y+y,w,h);
    part.spriteFrame = crop;
    part.node.once(Node.EventType.NODE_DESTROYED,()=>crop.destroy());
  }
  const tail = p.art.get('ui.chances1100').rect.height;
  p.art.pic(content,'ui.chances1100',0,-top-1100-tail/2,317,tail);
  p.art.pic(content,'money.ticket',multiple===10?-10:0,-top-759,39);
  textAt(content,'Fare','×'+multiple+'　转 1 盘',69,-top-759,18,brown);
  textAt(content,'Example','2 条线 × '+multiple+' 倍 =',23,-top-794,17,brown);
  textAt(content,'Draws',(multiple*2)+' 抽',118,-top-794,20,crimson);
  paperTrack(body,165,cy-246,489,top+height,list);
  tap(body,'Jump',-93,cy-768,130,53,() => {
    const pos = view.getScrollOffset();
    view.scrollToPercentVertical(pos.y > 250 ? 1 : 1-500/view.getMaxScrollOffset().y,0);
  });
  tap(body,'Log',67,cy-769,183,62,() => { dismiss(); history(p); });
}

/** @param r 原版单盘记录。@returns 按物品与首获类型计数，首获角色和后续碎片分列。 */
function totals(r: DrawResult) {
  const map = new Map<number,{id:number;first:boolean;count:number}>();
  for (const row of r.rewards) for (const item of row.picks) {
    const first = 'first' in item && item.first;
    const key = item.id*2 + Number(first);
    const found = map.get(key);
    if (found) found.count++;
    else map.set(key,{id:item.id,first,count:1});
  }
  return Array.from(map.values());
}

/** @param p 当前页面。@param row 单次记录。@param r 真实盘面。@param pitch 每行高度。@returns 无。 */
function card(p: Page, row: Node, r: DrawResult, pitch: number) {
  const size = Math.min(98.57, pitch - 23.5);
  const left = -142.5 + size, right = 129.5;
  const center = (left+right)/2;
  const head = pitch*0.33 - 3;
  part(p,row,'entry',0,0,316,pitch-2);
  p.art.pic(row,'recap.divider',center,head-19,right-left,2);
  mini(p,row,r,-146.4 + size/2,0.65,size);
  const paint = p.art.pic(row,'art.redpaint',left+24.7,head,49.44,21);
  paint.grayscale=!r.rewards.length;
  textAt(row,'Multiple','×'+r.multiple,left+24.7,head,15,Color.WHITE);
  const entries = totals(r), count = entries.reduce((n,t)=>n+t.count,0);
  const result = r.rewards.length?'命中'+r.rewards.length+'条线·'+count+'抽':'未连线';
  const label = textAt(row,'Title',result,right,head,15,brown);
  label.node.getComponent(UITransform)!.setAnchorPoint(1,0.5);
  p.art.pic(row,'mark.chevron',141,0,16);
  if (!entries.length) { textAt(row,'Empty','本次未获得奖励',center,-pitch*.158,15,brown); return; }
  const extra = entries.length > 4;
  const n = Math.min(entries.length,4);
  const single = entries.length === 1;
  const w = single ? Math.min(51.97,pitch*.423) : Math.min(36.17,pitch*.309);
  const rowY = -pitch*.152;
  entries.slice(0,extra?3:4).forEach(({id,count,first},i) => {
    const x = single ? left+4.5+w/2 : center + (i-(n-1)/2)*(w+5.46);
    const y = single ? rowY : rowY+9.4;
    const tile = prize(p,row,id,first,x,y,w);
    if (first) {
      const pin = plate(tile,'New',w*.46,w*.46,w*.3,new Color(192,33,27),w*.23);
      pin.setPosition(w*.3,w*.3);
      textAt(pin,'Fresh','新',0,0,12,Color.WHITE);
    }
    if (single) textAt(row,'Name',names[id]+(id<12&&!first?'碎片':''),center+w/2,rowY+10,15,brown);
    textAt(row,'Qty','×'+count,single?center+w/2:x,single?rowY-10:y-w/2-9,15,brown);
  });
  if (extra) {
    const more = plate(row,'Other',w,w,rowY,new Color(229,179,97,107),3);
    more.setPosition(center+1.5*(w+5.46),rowY);
    textAt(more,'Amount','+'+(entries.length-3),0,8,15,brown);
    textAt(more,'Unit','种',0,-8,15,brown);
  }
}

/** @param p 主页。@param offset 从回放恢复时的滚动偏移。@returns 无，每屏三盘，只构建窗口前后的记录。 */
export function history(p: Page, offset = 0) {
  p.ledger?.(true);
  const frame = sheet(p,p.root,'History','log',()=>p.ledger?.(false));
  const {body,dismiss} = frame;
  const {cy,cut} = paperSize(p,body,'log',frame.cy);
  const list = p.s.history, height = 393-cut, pitch = height/3;
  p.art.pic(body,'recap.divider',0,cy-285.5,302,3);
  const count = p.art.pic(body,'mark.bar',0,cy-285.5,156.68).node;
  title(count,'Label','最近  '+ list.length +'  次',0,0,17,paper);
  if (!list.length) textAt(body,'Empty','暂无转盘记录',0,cy-365,18,brown);
  const top = cy-303;
  const rows = scroll(body,'Records',0,top-height/2,327,height,pitch*list.length);
  const { content, view } = rows;
  const visible = new Map<number,Node>();
  const update = () => {
    const start = Math.max(0,Math.floor(view.getScrollOffset().y/pitch)-1);
    visible.forEach((row,i) => { if (i<start || i>=start+6) { row.destroy(); visible.delete(i); } });
    for (let i=start; i<Math.min(list.length,start+6); i++) {
      if (visible.has(i)) continue;
      const r=list[i], row = node(content,'Draw'+i,-3.56,-(i+.5)*pitch);
      visible.set(i,row);
      card(p,row,r,pitch);
      tap(row,'Details',0,0,318,pitch,() => {
        const previous = view.getScrollOffset().y;
        dismiss(); showDraw(p,r,() => history(p,previous));
      });
    }
  };
  view.node.on('scrolling',update);
  if (offset > 0) view.scrollToPercentVertical(1-offset/Math.max(1,list.length*pitch-height),0);
  update();
  paperTrack(body,162,top-3,height-6,pitch*list.length,rows);
}
