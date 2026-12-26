import { Color, Graphics, Node, Rect, Sprite, SpriteFrame, UITransform } from 'cc';
import { alignCaption, gold, ink, node, plate, paper } from '../arena/Controls';
import { names, quality } from '../domain/Catalog';
import type { DrawResult } from '../domain/Progress';
import { lines } from '../domain/Summon';
import type { Page } from './Layout';
import { tap, textAt } from './Layout';
import { icon, symbolKeys } from './Artwork';
import { brown, crimson, face, part, scroll, sheet, title } from './Skin';

/**
 * @param p 页面。@param body 奖励纸面。@param panel 已有中奖卷轴。@param height 适配后的卷轴高度。
 * @returns 去掉顶部立绘的纸面帧。短屏原版只缩小双人立绘，月扣、花饰、标题和收下按钮都保持原字号与宽度。
 */
function compactWinners(p: Page, body: Node, panel: Sprite, height: number) {
  const source = panel.spriteFrame!, { x, y, width, height: original } = source.rect;
  // 原图 22.74rem × 536/1174，裁切后的立绘占首行 222 × 101，以下为完整标题。
  const rem = 9.75, band = 101, portrait = 222;
  const size = 17.55 * rem, side = (width - size) / 2, edge = (width - portrait) / 2;
  const seam = panel.node.position.y + height / 2 - band;
  /** @param left,top 图集内的相对起点。@param w,h 分区尺寸。@returns 共享原纹理的帧，随弹窗释放。 */
  function slice(left: number, top: number, w: number, h: number) {
    const frame = new SpriteFrame();
    frame.texture = source.texture;
    frame.rect = new Rect(x+left,y+top,w,h);
    body.once(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
    return frame;
  }
  // 在深蓝题签上缘分开图集。左右保留外侧流苏，只让靠近立绘的金弧填补收窄的空间。
  for (const dir of [-1,1]) {
    const cap = p.art.pic(body,'ui.win',dir*(width-side)/2,seam+band/2,side,band);
    const frame = slice(dir<0?0:width-edge,0,edge,band);
    if (dir<0) frame.insetLeft=56;
    else frame.insetRight=56;
    cap.spriteFrame=frame;
    cap.type=Sprite.Type.SLICED;
  }
  const h = size * band / portrait;
  p.art.pic(body,'ui.win',0,seam+h/2,size,h).spriteFrame=slice(edge,0,portrait,band);
  const moon = p.art.get('art.moon').rect;
  const clasp = seam + band - (7.81 + .69 + 1.6*moon.height/moon.width)*rem;
  p.art.pic(body,'art.moon',0,clasp,3.2*rem);
  panel.node.setPosition(0,panel.node.position.y-band/2);
  const frame=slice(0,band,width,original-band);
  frame.insetTop=178-band;
  return frame;
}

/**
 * @param p 页面。@param body 纸面。@param style 账本皮肤。@param cy 长屏中心。
 * @returns 纸内坐标原点和短屏缩减高度。保留上下装饰原比例，只伸缩纸张中段。
 */
function paperSize(p: Page, body: Node, style: 'log' | 'miss' | 'win', cy: number) {
  const room = p.top - p.bottom;
  const short = p.height * 18 < p.width * 35;
  const [, , , h] = p.art.boxes[style];
  const cut = style === 'miss' ? (short ? 17.25 : 0) : 763.1 - room - (short ? (style === 'log' ? 20.87 : 29.93) : 0);
  const top = style === 'miss' ? (short ? 24.5 : 33.5) : style === 'win' ? (short ? 26.5 : 20.5) : 9;
  const outer = body.parent!;
  outer.setScale(1, 1, 1);
  outer.setPosition(0, (p.top + p.bottom) / 2 + top);
  // 短屏切片时按 CSS 边框取整，避免下方印在纸面上的按钮偏到热区下缘。
  if (short && style !== 'miss') body.getChildByName('ui.' + style)!.setPosition(0, style === 'win' ? .6 : .72);
  const split = short && style === 'win';
  if (split || Math.abs(cut) > 0.5) {
    const panel = body.getChildByName('ui.' + style)!.getComponent(Sprite)!;
    const frame = split ? compactWinners(p,body,panel,h-cut) : panel.spriteFrame!.clone();
    if (!split) {
      frame.insetTop = style === 'log' ? 190 : 178;
      body.once(Node.EventType.NODE_DESTROYED, () => frame.destroy());
    }
    frame.insetBottom = 81;
    panel.spriteFrame = frame;
    panel.type = Sprite.Type.SLICED;
    panel.node.getComponent(UITransform)!.height = frame.rect.height - cut;
    body.getComponent(UITransform)!.height = h - cut;
  }
  cy -= cut / 2;
  // 热区以原版 .sheet 的内边距为准。透明裁切保留了伸出纸面的立绘，不能用裁切后高度定位。
  const rem = 9.75;
  const cssHeight = style === 'miss' ? (short?43.56:45.33)*rem :
    room - (style === 'log' ? (short?18.08:20.22) : (short?18.56:21.63))*rem;
  const cssOffset = style === 'miss' ? (short ? 0.07 : -0.81) : style === 'log' ? (short?1.63:1.74) : (short?1.2:1.85);
  const center = -top-cssOffset*rem;
  const paperTop = center + cssHeight/2;
  const paperBottom = center - cssHeight/2;
  body.getChildByName('Close')?.setPosition(150.91, paperTop - 4.35*rem);
  return { cy, cut, paperTop, paperBottom };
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
  const litEdge = new Color(255,174,25), paperEdge = new Color(255,251,230);
  r.board.forEach((type,i) => {
    const {x,y} = pos(i);
    const box = plate(board,'Cell'+i,cell,cell,y,new Color(158,99,52),3);
    box.setPosition(x,y);
    const tile = plate(box,'Paper',cell-2,cell-2,0,hits.has(i)?lit:bg,3);
    // 原版每格有一条内描边。中奖格用琥珀色，非中奖格保留浅色纸边。
    const rim=tile.getComponent(Graphics)!;
    rim.lineWidth=1.17;
    rim.strokeColor=hits.has(i)?litEdge:paperEdge;
    rim.roundRect((3.17-cell)/2,(3.17-cell)/2,cell-3.17,cell-3.17,2);
    rim.stroke();
    const size = cell * .97 - 2;
    p.art.pic(tile,symbolKeys[type],0,0,size,size);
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
  const size = w*(id<12?.84:.83);
  p.art.pic(tile,icon(id),0,0,size,size);
  if (id < 12) p.art.pic(tile,'art.stamp',-w*.335,-w*.325,w*.37);
  return tile;
}

/** @param body 正文区域。@param w 轨道横坐标。@param top 轨道上缘。@param h 可视高度。@param total 列表总高度。@param list 可滚动内容。@returns 即时跳转后的更新函数，不溢出时不创建轨道。 */
function paperTrack(body: Node, w: number, top: number, h: number, total: number, list: ReturnType<typeof scroll>) {
  const viewport = list.view.node.getComponent(UITransform)!.height;
  if (total <= viewport + 1) return;
  const rail = plate(body,'Track',5,h,top-h/2,new Color(148,83,31,130),2);
  rail.setPosition(w,top-h/2);
  const size = h * Math.max(0.06,viewport/total);
  const thumb = plate(rail,'Thumb',7,size,0,new Color(166,50,19),3);
  const update = () => thumb.setPosition(0,(h-size)*(0.5 - Math.max(0, Math.min(1,list.view.getScrollOffset().y/(total-viewport)))));
  list.view.node.on('scrolling',update);
  update();
  return update;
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
  const {cut,paperBottom,paperTop} = paperSize(p,body,skin,frame.cy);
  if (won) {
    const num = textAt(body,'Lines',String(n),0,paperTop-7.15*9.75-4,7.22*9.75,new Color(207,36,25));
    num.enableOutline = true; num.outlineColor = new Color(255,249,233); num.outlineWidth = 1.5;
    alignCaption(num,true);
  }
  const compact = p.height * 18 < p.width * 35;
  // 未连线页的摘要在普通块内，短屏按原版栅格落点将正文下移半个设计像素。
  // 只补正文偏移，卷轴外框和底部返回热区仍使用未取整的 CSS 坐标。
  const shortMiss = !won && compact;
  const top = paperTop - 12.33*9.75 - (shortMiss ? .5 : 0);
  const h = (won ? 367 : 260) - cut;
  const rowHeight = (count: number) => Math.max(h/2 - 47.58, 14 + Math.ceil(count/5)*(count < 3 ? 119 : 104) - 7);
  const length = won ? h/2 + r.rewards.reduce((v,row) => v + 47.58 + rowHeight(row.picks.length),0) : h;
  const list = scroll(body,'Rewards',0,top-h/2,331,h,length);
  const {content} = list;
  part(p,content,'summary',0,-14.77);
  const draws = r.rewards.reduce((v,row)=>v+row.picks.length,0);
  alignCaption(textAt(content,'Info','消耗'+r.multiple+'张抽卡券　·　共抽取'+draws+'次',0,shortMiss?-16.45:-15.77,17.55,brown));
  mini(p,content,r,0,won?-94.33:-121.22,won?116.32:149.47);
  if (!n) textAt(content,'Empty','本次未获得奖励',0,compact?-221.4:-222,18,new Color(112,68,42));
  let y = h/2;
  r.rewards.forEach(({ group, picks }) => {
    const height = rowHeight(picks.length), line = -y - 21.3;
    p.art.pic(content,'recap.divider',0,line,325,3);
    p.art.pic(content,'mark.bar',0,line,245);
    alignCaption(title(content,'Type',['忍者','通灵兽','忍具'][group],-23,line,20.67,Color.WHITE));
    alignCaption(textAt(content,'Amount','×'+picks.length,group===1?37.63:27.3,line+.6,21.45,gold),true);
    const grid = -y - 44.65 - height/2;
    // trim.inset 的边框按固定尺寸平铺，不随奖品行数变粗。
    const inset = p.art.pic(content,'trim.inset',0,grid,325,height);
    const frame = inset.spriteFrame!.clone();
    frame.insetLeft = frame.insetRight = frame.insetTop = frame.insetBottom = 16;
    inset.spriteFrame = frame;
    inset.type = Sprite.Type.SLICED;
    inset.node.once(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
    const size = picks.length<3?74.1:59.17;
    picks.forEach((item,i) => {
      const per = Math.min(5,picks.length-5*Math.floor(i/5));
      const x = (i%5-(per-1)/2)*(size+3.12);
      const yy = grid - (Math.floor(i/5)-(Math.ceil(picks.length/5)-1)/2)*104 + (compact ? .5 : .4);
      const tile = node(content,'Pick'+i,x,yy);
      const first = 'first' in item && item.first, id = item.id;
      prize(p,tile,id,first,0,19,size);
      const caption = 19 - size/2 - 10.5;
      alignCaption(textAt(tile,'Name',names[id],0,caption,14,brown));
      if (first) plate(tile,'New',46,18,caption-18,crimson,5);
      alignCaption(textAt(tile,'Result','copy' in item?'入库 +1':first?'新获得':'碎片 +1',0,caption-18,14,first?Color.WHITE:crimson));
    });
    y += 47.58 + height;
  });
  paperTrack(body,162.28,top-4.29,h-11.7,length,list);
  const done = tap(body,'Done',0,paperBottom+(.22+6.1/2)*9.75,245,59.48,dismiss);
  if (back) {
    p.art.pic(done,'art.cta',0,0,245,59);
    title(done,'Back','返回记录',0,1,29,brown);
  }
}

/** @param p 主页。@param multiple 本次倍率。@returns 无。保留原有图解，把会随倍率变化的两行独立渲染。 */
export function odds(p: Page, multiple: number) {
  const { body, dismiss, cy } = sheet(p,p.root,'Odds','odds');
  const compact = p.height * 18 < p.width * 35;
  const squeeze = body.parent!.scale.y;
  const rem = 9.75;
  const half = p.art.boxes.odds[3] / 2;
  const height = half * 2 * squeeze;
  const pitch = (height - 12.63 * rem) / 1412;
  const viewport = compact ? (height - 10.15*rem - 2.48*rem - 83*pitch) / squeeze : 500;
  const edge = compact ? half - 10.15*rem/squeeze : cy-242;
  const [,top,,length] = p.art.boxes.chances;
  const span = viewport + (top + length - 500) / squeeze;
  const list = scroll(body,'Guide',-0.5,edge-viewport/2,317,viewport,span);
  const { content, view } = list;
  const id = 'ui.chances0', source = p.art.get(id);
  /** @param root 滚动分区。@param sy,h 图集内的起始行与行数。@param dy,dh 目标行与高度。@param x,w 列范围。@returns 引用公共图集分区的精灵节点。 */
  function cut(root: Node, sy: number, h: number, dy: number, dh: number, x=0, w=317) {
    const piece = p.art.pic(root,id,x+(w-317)/2,-dy-dh/2,w,dh);
    const crop = new SpriteFrame();
    crop.texture = source.texture;
    crop.rect = new Rect(source.rect.x+x,source.rect.y+sy,w,h);
    piece.spriteFrame = crop;
    piece.node.once(Node.EventType.NODE_DESTROYED,()=>crop.destroy());
    return piece.node;
  }
  if (compact) {
    // ui/supplies.css 的四种符号、三种连线与命中率共用固定字号，行距分别由 --pitch 控制。
    // 以 360 版正文可视高度 410 为量尺，分别保留行高，避免把各节压成同一比例。
    const unit = viewport / 410;
    for (const [sy,h,y,dh] of [[0,73,4,65],[79,41,75,38],[132,33,118,26],
      [268,16,231.5,15],[305,59,259,48],[375,33,316,27],[418,57,351,46]]) {
      cut(content,sy,h,y*unit,dh*unit);
    }
    // 连线示例是方格，必须同时调整两轴，中心仍按三列等分。
    const size = 79 * unit * squeeze;
    for (const [i,x] of [7,114,220].entries()) {
      const board = cut(content,175,91,0,91,x,91);
      board.setPosition((i-1)*106.78,-188.5*unit);
      board.setScale(size/91,size/91/squeeze,1);
    }
  } else cut(content,0,489,top,489);

  // 图解和各奖池在首屏之后自然延伸，第一屏的高度变化不会压缩后面的文字与头像。
  const rules = node(content,'Rules',0,-viewport);
  rules.setScale(1,1/squeeze,1);
  cut(rules,489,244,0,244);
  cut(rules,733,76,244,76,0,113);
  cut(rules,809,291,320,291);
  const tail = p.art.get('ui.chances1100').rect.height;
  p.art.pic(rules,'ui.chances1100',0,-611-tail/2,317,tail);
  p.art.pic(rules,'money.ticket',multiple===10?-10:0,-270,39);
  textAt(rules,'Fare','×'+multiple+'　转 1 盘',69,-270,18,brown);
  textAt(rules,'Example','2 条线 × '+multiple+' 倍 =',23,-305,17,brown);
  textAt(rules,'Draws',(multiple*2)+' 抽',118,-305,20,crimson);
  const sync = paperTrack(body,165,edge-4,viewport-11,span,list);
  const paperBottom = (p.top+p.bottom)/2 - body.parent!.position.y - (p.top-p.bottom)*(.055+.858/2);
  const keys = (paperBottom + (6.33/2-.15)*rem)/squeeze;
  tap(body,'Jump',-93.49,keys,130,53.43/squeeze,() => {
    const pos = view.getScrollOffset();
    view.scrollToPercentVertical(pos.y > viewport/2 ? 1 : 1-viewport/view.getMaxScrollOffset().y,0);
    sync?.();
  });
  tap(body,'Log',66.93,keys,183.1,62/squeeze,() => { dismiss(); history(p); });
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
  const left = -142.37 + size, right = 129.61;
  const center = (left+right)/2;
  const rem = 9.75, inner = pitch - 1.57*rem;
  // ledger.css 卡内上下留白不对称。标题、奖励预览按剩余空间的 34% 和 66% 分行。
  const head = .065*rem + inner*.33 + .19*rem;
  const compact = p.height*18<p.width*35;
  // 390 宽的原切片左缘在 33，行热区中心在 191.44。只将纸框吸附到源像素。
  const entry = part(p,row,'entry',compact?0:-.44,0,316,pitch-2);
  if (compact) {
    const frame = entry.spriteFrame!.clone();
    frame.insetTop=frame.insetBottom=2.3*rem;
    entry.spriteFrame=frame;
    entry.type=Sprite.Type.SLICED;
    row.once(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
  }
  p.art.pic(row,'recap.divider',center,.065*rem+inner*.16+1,right-left,2);
  mini(p,row,r,-146.4 + size/2,0.65,size);
  const paint = p.art.pic(row,'art.redpaint',left+24.7,head,49.44,21);
  paint.grayscale=!r.rewards.length;
  alignCaption(textAt(row,'Multiple','×'+r.multiple,left+24.7,head,14.92,Color.WHITE),true);
  const entries = totals(r), count = entries.reduce((n,t)=>n+t.count,0);
  const result = r.rewards.length?'命中'+r.rewards.length+'条线·'+count+'抽':'未连线';
  const label = textAt(row,'Title',result,right,head,14.92,brown);
  label.node.getComponent(UITransform)!.setAnchorPoint(1,0.5);
  p.art.pic(row,'mark.chevron',141.5,.65,16);
  const rowY = .065*rem - inner*.17 - .07*rem;
  if (!entries.length) { alignCaption(textAt(row,'Empty','本次未获得奖励',center,rowY,14.92,brown)); return; }
  const extra = entries.length > 4;
  const n = Math.min(entries.length,4);
  const single = entries.length === 1;
  const w = single ? Math.min(51.97,pitch*.423) : Math.min(36.17,pitch*.309);
  entries.slice(0,extra?3:4).forEach(({id,count,first},i) => {
    const x = single ? left+4.5+w/2 : center + (i-(n-1)/2)*(w+5.46);
    const y = single ? rowY : rowY+8.86;
    const tile = prize(p,row,id,first,x,y,w);
    if (first) {
      const pin = plate(tile,'New',w*.46,w*.46,w*.3,new Color(192,33,27),w*.23);
      pin.setPosition(w*.3,w*.3);
      textAt(pin,'Fresh','新',0,0,12,Color.WHITE);
    }
    if (single) textAt(row,'Name',names[id]+(id<12&&!first?'碎片':''),center+w/2,rowY+10,15,brown);
    alignCaption(textAt(row,'Qty','×'+count,single?center+w/2:x,single?rowY-10:y-w/2-8.86,15.405,brown),true);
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
  const {cy,cut,paperTop} = paperSize(p,body,'log',frame.cy);
  // openSheet 默认聚焦关闭印。焦点环画在原有热区内，触摸纸面后移除，不新增点击目标。
  const focus=body.getChildByName('Close')!.addComponent(Graphics);
  focus.strokeColor=ink; focus.lineWidth=2;
  focus.circle(0,0,52.065/2-4); focus.stroke();
  focus.strokeColor=paper; focus.lineWidth=3;
  focus.circle(0,0,52.065/2-1.5); focus.stroke();
  body.once(Node.EventType.TOUCH_START,()=>{ focus.enabled=false; },body,true);
  const list = p.s.history, height = 393-cut, pitch = height/3;
  p.art.pic(body,'recap.divider',0,paperTop-12.59*9.75,302,3);
  const count = p.art.pic(body,'mark.bar',0,paperTop-12.59*9.75,156.68).node;
  alignCaption(title(count,'Label','最近  '+ list.length +'  次',0,0,17.65,Color.WHITE));
  if (!list.length) textAt(body,'Empty','暂无转盘记录',0,cy-365,18,brown);
  const top = paperTop - 14.407*9.75;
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
  paperTrack(body,162.28,top-4.29,height-8.58,pitch*list.length,rows);
}
