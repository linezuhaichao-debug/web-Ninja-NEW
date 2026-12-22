import { Color, Node } from 'cc';
import { gold, ink, label, node, paper, plate } from '../arena/Controls';
import { ids, names, stages, heroes, quality } from '../domain/Catalog';
import { stageRewards, unlocked } from '../domain/Economy';
import { bossTraits, FINAL_WAVE, waveHealth } from '../domain/battle/BattleConfig';
import { power } from '../domain/Growth';
import { icon } from './Artwork';
import { panel, tap, textAt } from './Layout';
import type { Page } from './Layout';
import { brown, crimson, dockHeight, face, key, part, scroll, sheet, stars, title } from './Skin';

/** @param p 页面。@param slot 当前替换的阵位。@param done 已确认后刷新上一层。@returns 无，取消时不动原队。 */
function swap(p: Page, slot: number, done: () => void): void {
  const pet = slot === 3;
  const { body, dismiss, cy } = sheet(p,p.root,'Swap',pet?'summonPet':'squad');
  const origin = pet ? p.s.pet : p.s.team[slot];
  let selected = origin;
  const area = scroll(body,'Grid',0,cy-(pet?456:413),308,pet?374:416,pet?564:416);
  const rowHeight = pet ? 188 : 136;
  const pick = node(area.content,'Selected');
  const status = title(body,'State','',0,cy-645,16,brown,301);
  status.node.active = !pet;
  const select = (id: number) => {
    const index = ids[pet ? 1 : 0].indexOf(id);
    selected = id;
    pick.setPosition(pet && index === 4 ? 0 : index%2 ? 79 : -79, -rowHeight * (Math.floor(index/2)+0.5)+15);
    if (!pet) status.string = (id === origin ? '当前出战　' : '选择　') + names[id] + '　' + heroes[id][1] + ' Lv.' +
      p.s.roster[id].lv + '　' + ['中路','下路','上路'][slot];
  };
  ids[pet?1:0].forEach((id,i) => {
    const h = p.s.roster[id], beast = p.s.pets[id];
    const x = pet && i === 4 ? 0 : i%2 ? 79 : -79;
    const y = -rowHeight*(Math.floor(i/2)+0.5);
    const card = tap(area.content,'Choose'+id,x,y,138,rowHeight-5,() => {
      if (!h && !beast) return p.toast('尚未获得');
      select(id);
    });
    const image = p.art.pic(card,icon(id),0,pet?16:0,pet?132:124,pet?133:116);
    if (!h && !beast) { image.grayscale = true; p.art.pic(card,'trim.lock',0,8,42); }
    part(p,card,'rim'+quality[id],0,pet?16:0,pet?149:147,pet?149:139);
    const caption = plate(card,'Name',114,25,pet?-35:-43,ink,10);
    title(caption,'Text',names[id],0,0,18,paper);
    if (pet) stars(p,card,beast?.rank||0,8,0,-73,17);
    if (p.s.team.includes(id) || p.s.pet === id) part(p,card,'tag',-39,pet?66:42,55);
  });
  pick.setSiblingIndex(area.content.children.length-1);
  p.art.pic(pick,'trim.check',43,24,36);
  select(origin);
  key(p,body,'Confirm',pet?'确认出战':'出战',0,cy-(pet?681:694),pet?263:185,pet?64:50,() => {
    if (selected !== origin && !p.confirm({ type:'deploy', id:selected, slot })) return;
    dismiss(); done();
  });
}

/** @param p 当前页。@param parent 关卡或战报。@param index 关卡号。@param y 奖励区域中心。
 * @param tickets 首通或重玩。@returns 无。 */
export function loot(p: Page, parent: Node, index: number, y: number, tickets: boolean) {
  const reward = stageRewards(p.s,index);
  const list: [string,string,number][] = [['铜钱','ui.coin',reward.gold],['卷轴','ui.scroll',reward.scrolls],
    ['强化石','ui.stone',reward.stones]];
  if (tickets) list.push(['抽卡券','money.ticket',6]);
  list.forEach(([name,art,num],i) => {
    const x = (i-(list.length-1)/2)*(tickets?73:89);
    const slot = plate(parent,'Loot'+i,58,58,y+11,new Color(225,184,95),10);
    slot.setPosition(x,y+11);
    plate(slot,'Paper',54,54,0,new Color(255,235,194),9);
    p.art.pic(slot,art,0,0,58,58);
    const n = label(slot,'Amount','×'+num,-31,14,Color.WHITE);
    n.enableOutline = true; n.outlineColor = brown; n.outlineWidth = 2;
    title(slot,'Label',name,0,-52,15,brown);
  });
}

/** @param p 关卡页。@param index 关卡序号。@returns 无，侦查、编队、首通奖励与正式出战共用一份存档。 */
export function formation(p: Page,index: number): void {
  const chrome = p.root.children.filter(n => n.name !== 'summon' && n.active);
  chrome.forEach(n => { n.active=false; });
  const { body, dismiss, cy, cut } = sheet(p,p.root,'Formation','party',() => chrome.forEach(n => { n.active=true; }));
  const head=cy-cut/2, lower=cy+cut/2;
  const { boss } = stages[index], info = bossTraits[boss];
  p.art.pic(body,'road.brush',0,head-160,220,53);
  if (boss === 23) p.art.pic(body,'road.scene'+(index+1),0,cy-281,266,180-cut);
  title(body,'Heading',stages[index].name,0,head-160,36,paper);
  if (boss === 6) part(p,body,'enemy',-94,head-242);
  const bossName = plate(body,'Seal',44,90,head-242,crimson,22);
  bossName.setPosition(-94,head-242);
  bossName.active=boss!==6;
  title(bossName,'Name',names[boss].split('').join('\n'),0,0,21,paper);
  tap(body,'Scout',0,cy-280,266,180-cut,() => {
    const dialog = panel(p.root,'Scout',names[boss],330);
    label(dialog.body,'Move',info.move,66,22,gold);
    label(dialog.body,'Hp','生命 ' + waveHealth(index,FINAL_WAVE),20);
    textAt(dialog.body,'Hint',info.hint,0,-60,17,paper,305);
  });
  textAt(body,'Power',String(power(p.s)),38,lower-422,24,gold);
  [...p.s.team,p.s.pet].forEach((id,slot) => {
    const item = tap(body,'Slot'+slot,(slot-1.5)*70.2,lower-480,69,87,() => swap(p,slot,() => {
      dismiss(); formation(p,index);
    }));
    face(p,item,id,0,0,69);
  });
  loot(p,body,index,lower-630,false);
  tap(body,'Start',0,lower-719,266,64,() => p.fight(index));
}

/** @param p 关卡页。@returns 无，动态切换已通关、挑战、未解锁三种状态。 */
export function journey(p: Page): void {
  const room = p.top - p.bottom - dockHeight(p) - 98 - 62;
  const step = (room-14)/6;
  let y = p.top - 151;
  stages.forEach((_stage,i) => {
    const open = unlocked(p.s,i);
    const state = i < p.s.cleared ? 2 : open ? 1 : 0;
    const h = step + (state===1?14:0);
    const row = tap(p.root,'Stage'+i,0,y-h/2,360,h-4,() => open ? formation(p,i) : p.toast('先通关上一关'));
    part(p,row,'road'+i+state,0,0,state===1?378:362,h-3);
    y -= h;
  });
  part(p,p.root,'roadTitle',0,p.top-111);
  textAt(p.root,'Count',p.s.cleared+'/6',67,p.top-105,21,gold);
}
