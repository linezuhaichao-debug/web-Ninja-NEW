import { Color, director, Director, Node, sp, UITransform } from 'cc';
import { actor } from '../arena/Squad';
import { ArenaAssets } from '../arena/ArenaAssets';
import { action, gold, ink, node, paper, plate } from '../arena/Controls';
import { heroes, ids, names, petInfo } from '../domain/Catalog';
import { skillFactor } from '../domain/battle/Damage';
import { finisher, slotSkill } from '../domain/battle/Reels';
import { growthHints } from '../domain/Growth';
import { skill } from './Artwork';
import { dossier } from './Dossier';
import { part, stars, dot, title, dockHeight } from './Skin';
import { panel, tap, textAt, wine } from './Layout';
import type { Page } from './Layout';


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

/** @param p 图鉴页。@param id 角色号。@returns 无，进入完整详情时独立管理立绘分包和各层返回。 */
function detail(p: Page, id: number): void {
  const { art, root, width, height, top, bottom } = p;
  const pet = id >= 7;
  const layer = plate(root,'Profile',width,height,0,ink);
  layer.on(Node.EventType.TOUCH_START,()=>{});
  const bg = art.pic(layer,'profile',0,0,width,height);
  const res = new ArenaAssets();
  const backdrop = node(layer,'Decoration');
  const illustration = node(layer,'Artwork');
  const stage = node(layer,'Portrait');
  const foot = node(layer,'Eaves');
  const petSheet = Math.min(376,Math.max(343,(top-bottom)*0.519));
  const controls = node(layer,'Controls');
  let loading=false,closed=false,full=false,mode=0,animated=false;
  let figure:sp.Skeleton|undefined;
  const staticArt = id === 0 || id === 8;
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const position=()=>{
    const kind=pet?'bg.river':full||mode===3?'summon':'profile';
    bg.spriteFrame=art.get(kind);
    const rect=bg.spriteFrame.rect;
    const ratio=Math.max(width/rect.width,height/rect.height);
    bg.node.getComponent(UITransform)!.setContentSize(rect.width*ratio,rect.height*ratio);
    for(const parent of [backdrop,illustration,foot]) for(const child of [...parent.children]) child.destroy();
    const base=full?bottom:bottom+(pet?petSheet:mode===3?370:Math.min(357,(top-bottom)*0.508));
    const room=top-base;
    // motion.js 在 512 宽骨骼外加左右各 64、上下各 44 像素透明区。
    // 缩放守住原版画布的边界，脚底是骨架原点。半身和全身视图各自计算。
    const imageWidth=full?(pet?1.3:1.24)*width:pet?Math.min(1.21*width,1.07*room):
      mode===3?Math.min(1.18*width,1.02*room):Math.min(1.54*width,1.28*room);
    const scale=full&&!pet?Math.min(imageWidth/640,room*0.98/1112):imageWidth/640;
    const lift=!full&&!pet?id===1?0.19:id===5?0.12:0:0;
    const origin=pet?full?bottom+66.3+44*scale:base+room*0.46-256*scale:
      full?base+room*0.51-512*scale:top+room*lift-1068*scale;
    stage.setScale(scale,scale,1);
    stage.setPosition(pet?15.6:!full&&id===1?-19.5:0,origin);
    stage.active=!staticArt||animated;
    illustration.active=staticArt&&!animated;
    if (full&&!pet) {
      art.pic(foot,'scene.eaves',0,bottom+6,438);
      art.pic(foot,'art.moon',0,bottom+59,64);
    }
    if (pet&&full) art.pic(backdrop,'art.rockbase',0,base+136,572,177);
    else if (pet) part(p,backdrop,'crest',0,base+49);
    else if (!full && mode!==3) part(p,backdrop,'leaves',-16,top-room*0.36);
    if (!staticArt) return;
    const asset = pet ? full?'v10.wispfox':'art.fox' : full?'art.akafull':mode===3?'v10.equipduo':'art.hero';
    // CSS object-fit:contain 先按原图长宽比求交，再按画框中心定位。禁止单轴拉伸角色。
    const frame=art.get(asset).rect;
    const aspect=frame.width/frame.height;
    const maxW=pet?full?412:388:full?442:mode===3?410:446;
    const maxH=pet?full?Math.min(517,room*0.88):room-102:full?room-52:room+(mode===3?45:13);
    const w=Math.min(maxW,maxH*aspect), h=w/aspect;
    const x=pet?full?10:16:full?-1:mode===3?2:-5.4;
    const y=pet?full?Math.min(409,room*0.59):room/2-12.6:full?room/2-19.5:h/2-(mode===3?54.2:47);
    art.pic(illustration,asset,x,base+y,w,h);
  };
  position();
  const load = async () => {
    if (loading || closed) return;
    loading = true;
    try {
      const rigs = await res.skeletons('gallery');
      if (closed) return;
      figure = actor(stage, rigs.get('hero-' + id)!, 'Rig', 0, 0, 1);
      figure.setAnimation(0, 'idle', true);
      figure.paused=reduced;
    } catch {
      if (!closed) {
        const retry = action(layer, 'Retry', '重新加载立绘', 0, top - 139, 193, () => {
          retry.node.parent!.destroy(); load();
        });
      }
    } finally {
      loading = false;
      if (closed) res.release();
    }
  };
  load();
  const focus = () => {
    if (!figure||reduced) return;
    figure.setAnimation(0, 'focus', false);
    figure.addAnimation(0, 'idle', true);
  };
  const pose=tap(layer,'Pose',0,(top+bottom)/2,width,top-bottom,()=>{
    if (staticArt && full) { animated=!animated; position(); }
    focus();
  });
  pose.setSiblingIndex(controls.getSiblingIndex());
  const zoom=()=>{
    full=!full; animated=false;
    controls.active=!full; position();
    if (!full) focus();
  };
  part(p,layer,'bar',0,top-33);
  tap(layer,'Back',-151,top-33,66,56,()=>{
    if (full) return zoom();
    if (closed) return;
    closed=true;
    p.navigate(p.tab);
    if (!loading) director.once(Director.EVENT_AFTER_DRAW,()=>res.release());
  });
  tap(layer,'Zoom',159,top-33,59,55,zoom);
  const ability=(big:boolean)=>{
    const info=panel(layer,'Ability',big?finisher(id):slotSkill(id),320);
    art.pic(info.body,skill(id,big),0,45,75,75);
    textAt(info.body,'Text',abilityEffect(id,big),0,-65,16,undefined,306);
  };
  let info:Node|undefined;
  const show=(tab:number)=>{
    if (info) { info.active=false; info.destroy(); }
    mode=tab; position();
    const box=info=node(controls,'Info',0,bottom);
    const hero=p.s.roster[id], beast=p.s.pets[id];
    if(pet || mode===3) {
      const plaque=node(box,'Scroll',pet?-151:-157,top-bottom-(pet?142:113));
      if (pet) art.pic(plaque,'trim.name',0,0,51,153);
      else art.pic(plaque,'art.redpaint',0,0,146,56).node.angle=83;
      title(plaque,'Name',names[id].split('').join('\n'),0,0,26,pet?ink:paper);
      if (beast) stars(p,box,beast.rank,beast.rank,0,petSheet+13,28);
    } else {
      if (!id) part(p,box,'identity',-128,385);
      else {
        art.pic(box,'trim.inkName',-126,386,134,61);
        title(box,'Name',names[id],-126,386,33,paper);
      }
      art.pic(box,'art.redpaint',-36,406,99,38);
      title(box,'Type',heroes[id][1],-38,406,20,paper);
      if(hero) {
        const badge=plate(box,'Level',89,30,372,new Color(255,234,189),4);
        badge.setPosition(-39,372);
        textAt(badge,'LevelText','Lv. '+ hero.lv,0,0,21,wine);
        stars(p,box,hero.star,hero.star,65,372,Math.min(23,112/hero.star));
      }
    }
    const panel=pet?node(box,'PetSheet'):box;
    if (pet) panel.setScale(1,petSheet/376,1);
    dossier({p,id,root:panel,layer,mode,ability,show});
  };
  show(0);
}

/** @param p 忍者或通灵兽页。@returns 无。按图鉴顺序展示已拥有、未获得、队伍和养成提示。 */
export function collection(p: Page): void {
  const pool = ids[p.tab];
  const hints = growthHints(p.s);
  const count = pool.filter(id => p.s.roster[id] || p.s.pets[id]).length;
  const start = p.top - 145;
  const h = Math.max(118, (start - p.bottom - dockHeight(p) - 12) / 3);
  pool.forEach((id,i) => {
    const wide = pool.length % 2 && i === pool.length - 1;
    const w = wide ? 223 : 183;
    const x = wide ? 0 : i % 2 ? 95.5 : -95.5;
    const card = tap(p.root, 'Character' + id, x, start - h * (Math.floor(i / 2) + 0.5), w,h-1, () => detail(p,id));
    const image = part(p,card,'card' + id,0,0,w,h-1);
    const hero = p.s.roster[id], pet = p.s.pets[id];
    if (!hero && !pet) {
      image.grayscale = true;
      image.color = new Color(151,151,151);
      p.art.pic(card,'trim.lock',0,2,41);
    }
    const name = plate(card,'Caption', w-12,32,-h*0.34,gold,6);
    plate(name,'Ink',w-14,30,0,new Color(20,20,36),6);
    title(name,'Name',names[id], -(w-12)/2 + (hero ? 25 : p.tab ? 32 : 26),0,p.tab ? 18 : 20,paper);
    if (hero || pet) textAt(name,'Level',hero ? 'Lv.' + hero.lv : pet.rank + '阶',hero ? -15 : (w-12)/2-21,0,14,paper);
    stars(p,name,hero?.star || pet?.rank || 0,8,hero ? 44 : pet ? 11 : 25,0,wide ? 12 : 9.5);
    if (p.s.team.includes(id) || p.s.pet === id) part(p,card,'team',w/2-31,h/2-23);
    if (hints.heroes.has(id) || hints.pets.has(id)) dot(p,card,10-w/2,h*0.32);
  });
  part(p,p.root,p.tab ? 'petTitle':'ninjaTitle',0,p.top-108);
  textAt(p.root,'Count',count+'/'+pool.length,p.tab?54:46,p.top-102,22);
}
