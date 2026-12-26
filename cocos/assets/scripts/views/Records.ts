import { Color, Graphics, Node } from 'cc';
import { gold, node, plate, paper } from '../arena/Controls';
import { names, quality } from '../domain/Catalog';
import type { DrawResult } from '../domain/Progress';
import { lines } from '../domain/Summon';
import type { Page } from './Layout';
import { tap, textAt, tiers } from './Layout';
import { icon, symbolKeys } from './Artwork';
import { brown, crimson, face, part, scroll, sheet, title } from './Skin';

/**
 * @param p 主页。@param root 记录项。@param r 真实盘面。@param x,y 中心。@param side 九格边长。
 * @returns 无。历史与结算只按记录标线，始终不参与再次抽取。
 */
function mini(p: Page, root: Node, r: DrawResult, x: number, y: number, side: number) {
  const board = node(root,'Board',x,y);
  const cell = side/3;
  const pos = (i: number) => ({ x:(i%3-1)*cell, y:(1-Math.floor(i/3))*cell });
  plate(board,'Rim',side+4,side+4,0,brown,8);
  plate(board,'Inner',side+2,side+2,0,gold,7);
  const hits = new Set(r.rewards.reduce<number[]>((a,b)=>a.concat(lines[b.line]),[]));
  r.board.forEach((type,i) => {
    const {x,y} = pos(i);
    const box = plate(board,'Cell'+i,cell,cell,y,new Color(138,84,39),3);
    box.setPosition(x,y);
    const tile = plate(box,'Paper',cell-2,cell-2,0,hits.has(i)?new Color(255,225,134):paper,3);
    p.art.pic(tile,symbolKeys[type],0,0,cell-2,cell-2);
  });
  const marks = node(board,'Lines').addComponent(Graphics);
  for (const { line } of r.rewards) {
    const first = pos(lines[line][0]), last = pos(lines[line][2]);
    for (const [thick,color] of [[5,brown],[3,crimson],[2,gold]] as const) {
      marks.lineWidth = thick; marks.strokeColor = color;
      marks.moveTo(first.x,first.y); marks.lineTo(last.x,last.y); marks.stroke();
    }
  }
}

/** @param p 当前主页。@param r 已入账记录。@param back 来自历史时恢复原滚动位置。@returns 无。 */
export function showDraw(p: Page, r: DrawResult, back?: () => void) {
  const n = r.rewards.length, won = n > 0;
  p.ledger?.(true);
  const { body, dismiss, cy } = sheet(p,p.root,'Result',won?'win':'miss',()=>{
    p.ledger?.(false);
    back?.();
  },false);
  if (won) {
    const num = textAt(body,'Lines',String(n),0,cy-240,53,crimson);
    num.enableOutline = true; num.outlineColor = paper; num.outlineWidth = 2;
  }
  const length = won ? 183 + r.rewards.reduce((v,row) => v+48+Math.ceil(row.picks.length/5)*131,0) : 260;
  const h = won?367:260;
  const { content } = scroll(body,'Rewards',0,cy-(won?474.5:450),330,h,length);
  part(p,content,'summary',0,-15);
  title(content,'Info','消耗'+r.multiple+'张抽卡券　·　共抽取'+(r.multiple*n)+'次',0,-15,17,brown,278);
  mini(p,content,r,0,won?-94:-122,won?116:150);
  if (!n) title(content,'Empty','本次未获得奖励',0,-229,20,brown);
  let y = -205;
  r.rewards.forEach(({ group, picks, line }) => {
    p.art.pic(content,'mark.bar',0,y,245,36);
    title(content,'Type',['忍者','通灵兽','忍具'][group]+'  ×'+picks.length,0,y,20,paper);
    picks.forEach((item,i) => {
      const per = Math.min(picks.length,5);
      const x = (i%5-(per-1)/2)*62, yy=y-82-Math.floor(i/5)*131;
      const tile = tap(content,'Pick'+line+'_'+i,x,yy,60,103,() => p.toast('第 '+(line+1)+' 线 · '+names[item.id]));
      if (item.id < 12) face(p,tile,item.id,0,8,59);
      else {
        plate(tile,'Frame',56,56,8,tiers[quality[item.id]!],7);
        p.art.pic(tile,icon(item.id),0,8,52,52);
      }
      title(tile,'Name',names[item.id],0,-32,14,brown,60);
      title(tile,'Result','copy' in item?'忍具 ×1':item.first?'新获得':'碎片 +1',0,-50,13,crimson,61);
    });
    y -= 48+Math.ceil(picks.length/5)*131;
  });
  tap(body,'Done',0,cy-(won?690:609),245,59,dismiss);
}

/** @param p 当前主页。@returns 无，原概率说明和玩法图解为可滚动的图文，右侧打开实时记录。 */
export function odds(p: Page) {
  const { body, dismiss, cy } = sheet(p,p.root,'Odds','odds');
  // 导出的长图按 alpha 紧裁，第一行透明留白同样属于可滚动正文。
  const [,top,,height]=p.art.boxes.chances;
  const { content, view } = scroll(body,'Guide',0,cy-492,317,500,top+height);
  for (const offset of [0,1100]) {
    const id = 'ui.chances'+offset;
    const h = p.art.get(id).rect.height;
    p.art.pic(content,id,0,-top-offset-h/2,317,h);
  }
  tap(body,'Jump',-93,cy-768,130,53,() => {
    const pos = view.getScrollOffset();
    view.scrollToPercentVertical(pos.y > 250 ? 1 : 1-500/view.getMaxScrollOffset().y,0);
  });
  tap(body,'Log',67,cy-768,176,57,() => { dismiss(); history(p); });
}

/** @param p 主页。@param offset 从回放恢复时的滚动偏移。@returns 无，最多 60 盘，只渲染窗口前后两行。 */
export function history(p: Page, offset = 0) {
  p.ledger?.(true);
  const { body, dismiss, cy } = sheet(p,p.root,'History','log',()=>p.ledger?.(false));
  const list = p.s.history, pitch = 131;
  const count = p.art.pic(body,'mark.bar',0,cy-286,183,27).node;
  title(count,'Label','最近 '+ list.length +' 次',0,0,15,paper);
  if (!list.length) title(body,'Empty','暂无转盘记录',0,-60,18,brown);
  const { content, view } = scroll(body,'Records',-3,cy-500,327,393,pitch*list.length);
  const visible = new Map<number,Node>();
  const update = () => {
    const start = Math.max(0,Math.floor(view.getScrollOffset().y/pitch)-1);
    visible.forEach((row,i) => { if (i<start || i>=start+6) { row.destroy(); visible.delete(i); } });
    for (let i=start; i<Math.min(list.length,start+6); i++) {
      if (visible.has(i)) continue;
      const r=list[i], row = node(content,'Draw'+i,0,-65-i*pitch);
      part(p,row,'entry',0,0);
      p.art.pic(row,'recap.divider',41,21,176,3);
      visible.set(i,row);
      mini(p,row,r,-94,0,99);
      const paint = p.art.pic(row,'art.redpaint',-19,40,57,25);
      paint.grayscale=!r.rewards.length;
      textAt(row,'Multiple','×'+r.multiple,-19,40,15,Color.WHITE);
      title(row,'Title',r.rewards.length?'命中'+r.rewards.length+'线·'+r.multiple*r.rewards.length+'抽':'未连线',73,40,15,brown,115);
      const picks = r.rewards.reduce<number[]>((a,b) => a.concat(b.picks.map(it=>it.id)),[]);
      if (!picks.length) title(row,'Empty','本次未获得奖励',43,-9,15,brown);
      else {
        const unique = Array.from(new Set(picks));
        unique.slice(0,3).forEach((id,j) => {
          const x = -19+j*47;
          if (id<12) face(p,row,id,x,-6,39);
          else { part(p,row,'frame'+quality[id],x,-6,39,39); p.art.pic(row,icon(id),x,-6,36,36); }
          textAt(row,'Qty','×'+picks.filter(n=>n===id).length,x,-37,14,brown);
        });
        if (unique.length>3) title(row,'Other','+'+(unique.length-3),104,-5,16,crimson);
      }
      title(row,'More','»',140,0,25,brown);
      tap(row,'Details',0,0,316,123,() => {
        const previous = view.getScrollOffset().y;
        dismiss(); showDraw(p,r,() => history(p,previous));
      });
    }
  };
  view.node.on('scrolling',update);
  if (offset > 0) view.scrollToPercentVertical(1-offset/Math.max(1,list.length*pitch-393),0);
  update();
}
