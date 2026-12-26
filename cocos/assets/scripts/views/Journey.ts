import { Color, Node } from 'cc';
import { gold, ink, label, node, paper, plate } from '../arena/Controls';
import { ids, names, stages, heroes, quality } from '../domain/Catalog';
import { stageRewards, unlocked } from '../domain/Economy';
import { bossTraits, FINAL_WAVE, waveHealth } from '../domain/battle/BattleConfig';
import { power } from '../domain/Growth';
import { icon } from './Artwork';
import { tap, textAt } from './Layout';
import type { Page } from './Layout';
import { brown, dockHeight, face, key, part, scroll, sheet, stars, title } from './Skin';

/** @param p 页面。@param slot 当前替换的阵位。@param done 已确认后刷新上一层。@returns 无，取消时不动原队。 */
function swap(p: Page, slot: number, done: () => void): void {
  const pet = slot === 3;
  const { body, dismiss, cy } = sheet(p,p.root,'Swap',pet?'summonPet':'squad');
  const choices = [...ids[pet?1:0]];
  if (pet) choices.sort((a,b)=>Number(!!p.s.pets[b])-Number(!!p.s.pets[a]));
  const origin = pet ? p.s.pet : p.s.team[slot];
  let selected = origin;
  const area = scroll(body,'Grid',0,cy-(pet?456:415),308,pet?374:416,pet?564:416);
  const rowHeight = pet ? 188 : 136;
  const pick = node(area.content,'Selected');
  const status = title(body,'State','',-25,cy-645,16,brown,225);
  status.node.active = !pet;
  if (!pet) {
    const badge=plate(body,'Lane',47,22,cy-645,new Color(181,32,39),7);
    badge.setPosition(102,cy-645);
    title(badge,'Label',['中路','下路','上路'][slot],0,0,15,paper);
  }
  const select = (id: number) => {
    const index = choices.indexOf(id);
    if (!pet) confirm.string = id!==origin && p.s.team.includes(id) ? '交换位置' : '出战';
    selected = id;
    pick.setPosition(pet && index === 4 ? 0 : index%2 ? 79 : -79, -rowHeight * (Math.floor(index/2)+0.5)+15);
    if (!pet) status.string = (id === origin ? '当前出战　' : '准备出战　') + names[id] + '　' + heroes[id][1] + ' Lv.' +
      p.s.roster[id].lv;
  };
  choices.forEach((id,i) => {
    const h = p.s.roster[id], beast = p.s.pets[id];
    const x = pet && i === 4 ? 0 : i%2 ? 79 : -79;
    const y = -rowHeight*(Math.floor(i/2)+0.5)+(pet?6:0);
    const card = tap(area.content,'Choose'+id,x,y,138,rowHeight-5,() => {
      if (!h && !beast) return;
      select(id);
    });
    const image = p.art.pic(card,icon(id),0,pet?16:0,pet?132:124,pet?133:116);
    if (!h && !beast) { image.grayscale = true; p.art.pic(card,'trim.lock',0,8,42); }
    part(p,card,'rim'+quality[id],0,pet?16:0,pet?149:147,pet?149:139);
    const caption = plate(card,'Name',114,25,pet?-35:-43,ink,10);
    title(caption,'Text',names[id],0,0,18,paper);
    if (pet) stars(p,card,beast?.rank||0,8,0,-73,17);
    if (!pet && p.s.team.includes(id)) part(p,card,'tag',-39,pet?66:42,55);
  });
  pick.setSiblingIndex(area.content.children.length-1);
  p.art.pic(pick,'trim.check',pet?52:49,pet?58:31,37);
  const confirm=key(p,body,'Confirm',pet?'确认出战':'出战',0,cy-(pet?681:694),pet?263:185,pet?64:50,() => {
    if (selected !== origin && !p.confirm({ type:'deploy', id:selected, slot })) return;
    dismiss(); done();
  });
  select(origin);
  if (pet && choices.indexOf(origin)>=4) area.view.scrollToBottom(0);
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
  const chrome = p.root.children.filter(n => !['scene.chapters','summon','Formation','Swap'].includes(n.name) && n.active);
  chrome.forEach(n => { n.active=false; });
  const bg=p.root.getChildByName('scene.chapters')!;
  const clear=p.art.get('summon').rect;
  const ratio=Math.max(p.width/clear.width,p.height/clear.height);
  const cover=p.art.pic(p.root,'summon',0,0,clear.width*ratio,clear.height*ratio);
  bg.active=false;
  const { body, dismiss, cy, cut } = sheet(p,p.root,'Formation','party',() => {
    cover.node.destroy(); bg.active=true; chrome.forEach(n => { n.active=true; });
  });
  const head=cy-cut/2, lower=cy+cut/2;
  const { boss } = stages[index], info = bossTraits[boss];
  p.art.pic(body,'road.brush',0,head-160,220,53);
  title(body,'Heading',stages[index].name,0,head-160,36,paper);
  const night = boss !== 6;
  const height = 180-cut;
  const scout=tap(body,'Scout',0,cy-281,266,height,()=>{ detail.active=!detail.active; });
  if (night) {
    p.art.pic(scout,'road.scene'+(index+1),0,0,266,height);
    part(p,scout,'raider',18,0,229,height);
    part(p,scout,'raiderName',-94,height/2-51);
    part(p,scout,'question',113,19-height/2);
  } else part(p,scout,'enemy',-94,height/2-51);
  // 侦查原位展开，底部阵位与开战按钮仍可使用，再点同一张图收起。
  const detail=plate(scout,'Info',266,height,0,new Color(9,15,35,212),6);
  detail.active=false;
  title(detail,'Move','第'+FINAL_WAVE+'波 · '+info.move,0,height/2-27,21,gold);
  textAt(detail,'Stats','生命 '+waveHealth(index,FINAL_WAVE).toLocaleString('en-US')+'　攻击 '+stages[index].atk,0,height/2-58,16,paper);
  textAt(detail,'Hint',night?'上挑后现身 1.2 秒，受伤 +35%\n分身或接力追击可直接破防':'蓄力时削韧翻倍，破防打断重击',0,-32,16,paper,255);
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
  // ui/journey.css 使用 40rem 宽画布。挑战行占 1.18 份，其他五行各一份。
  const rem=390/40;
  const gap=.57*rem;
  const height = p.top-p.bottom-dockHeight(p)-(6.48+8.7+.28+1.2)*rem-gap*5;
  const step=height/(p.s.cleared<stages.length?6.18:6);
  let y=p.top-(6.48+8.7+.28)*rem;
  stages.forEach((_stage,i) => {
    const open = unlocked(p.s,i);
    const state = i < p.s.cleared ? 2 : open ? 1 : 0;
    const h = step * (state===1?1.18:1);
    const row = tap(p.root,'Stage'+i,0,y-h/2,state===1?377:360,h,open ? () => formation(p,i) : undefined);
    part(p,row,'road'+i+state,0,-1.5,state===1?378:362,h+3);
    y -= h+gap;
  });
  part(p,p.root,'roadTitle',0,p.top-111);
  textAt(p.root,'Count',p.s.cleared+'/6',67,p.top-105,21,gold);
}
