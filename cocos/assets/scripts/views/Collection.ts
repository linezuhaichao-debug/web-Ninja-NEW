import { Color, director, Director, Graphics, Mask, Node, sp, UITransform } from 'cc';
import { actor } from '../arena/Squad';
import { ArenaAssets } from '../arena/ArenaAssets';
import { alignCaption, action, gold, ink, node, paper, plate } from '../arena/Controls';
import { heroes, ids, names, quality } from '../domain/Catalog';
import { inspectAbility } from './Ability';
import { growthHints } from '../domain/Growth';
import { dossier } from './Dossier';
import { part, stars, dot, title, dockHeight } from './Skin';
import { tap, textAt, tiers, wine } from './Layout';
import type { Page } from './Layout';

/** @param parent 立绘名签。@param id 图鉴编号。@param x,y 菱形中心。@returns 无，颜色取角色品质。 */
function jewel(parent:Node,id:number,x:number,y:number) {
  const gem=node(parent,'Quality',x,y);
  gem.angle=45;
  const tier=quality[id],colors=[ink,gold,ink,tier?tiers[tier]:new Color(227,236,246)];
  [19,16,13,10].forEach((size,i)=>plate(gem,'Rim',size,size,0,colors[i]));
  plate(gem,'Light',1.5,7,1,paper).setPosition(-3,1);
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
  // 与 profile.css 的容器断点一致。只缩短纸面，技能卡和页签不跟着纵向拉伸。
  const compact=width*35>(top-bottom)*18;
  const petSheet = (compact?36.89:38.52)*9.75;
  const heroSheet = ((compact?29.37:29.96)+6.704)*9.75;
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
    const base=full?bottom:bottom+(pet?petSheet:mode===3?370.15:heroSheet);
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
      const eaves=art.get('scene.eaves').rect;
      art.pic(foot,'scene.eaves',0,bottom-37.15+219*eaves.height/eaves.width,438);
      art.pic(foot,'art.moon',0,bottom+59,64);
    }
    if (pet&&full) art.pic(backdrop,'art.rockbase',0,base+136,572,177);
    else if (pet) {
      const locked=!p.s.pets[id];
      if(locked) art.pic(backdrop,'art.rockbase',0,base+39,447,138);
      else part(p,backdrop,'crest',0,base+49);
    } else if (!full && mode!==3) part(p,backdrop,'leaves',-11,top-145);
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
    // motion.js 的点击偏转叠加在正在循环的呼吸上。独立轨道不重置待机相位和位移。
    const pulse=figure.setAnimation(1,'focus',false);
    if (pulse) {
      pulse.mixBlend=3; // Spine 3.8 MixBlend.add
      pulse.mixDuration=0;
      pulse.trackEnd=.87;
    }
  };
  const pose=tap(layer,'Pose',0,(top+bottom-68)/2,width,top-bottom-68,()=>{
    if (staticArt) {
      if (!full) return;
      animated=!animated; position();
      if (!animated) return;
      figure?.setAnimation(0,'idle',true);
    }
    focus();
  });
  pose.setSiblingIndex(controls.getSiblingIndex());
  part(p,layer,'bar',0,top-33);
  const restore=part(p,layer,'restore',160,top-33).node;
  restore.active=false;
  const zoom=()=>{
    full=!full; animated=false;
    controls.active=!full; position();
    restore.active=full;
  };

  tap(layer,'Back',-150.25,top-32.5,65.3,53.6,()=>{
    if (full) return zoom();
    if (closed) return;
    closed=true;
    p.navigate(p.tab);
    if (!loading) director.once(Director.EVENT_AFTER_DRAW,()=>res.release());
  });
  tap(layer,'Zoom',159.65,top-32.5,57,53.6,zoom);
  const ability=(big:boolean)=>inspectAbility(p,layer,id,big);
  let info:Node|undefined;
  const show=(tab:number)=>{
    p.root.parent?.getChildByName('Toast')?.destroy();
    if (info) { info.active=false; info.destroy(); }
    mode=tab; position();
    const box=info=node(controls,'Info',0,bottom);
    const hero=p.s.roster[id], beast=p.s.pets[id];
    if(pet || mode===3) {
      const plaque=node(box,'Scroll',pet?-151:-157,top-bottom-(pet?142:113));
      if (pet) art.pic(plaque,'trim.name',0,0,51,153);
      else art.pic(plaque,'art.redpaint',0,0,146,56).node.angle=83;
      title(plaque,'Name',names[id].split('').join('\n'),0,0,27,pet?ink:paper);
      if(!pet) art.pic(plaque,'art.moon',0,45,29);
      jewel(plaque,id,0,pet?-66:-57);
      if (beast) stars(p,box,beast.rank,beast.rank,0,petSheet+14,30.7);
    } else {
      const label=node(box,'Labels',0,heroSheet-357.5);
      if (!id) part(p,label,'identity',-128,385);
      else {
        art.pic(label,'trim.inkName',-126,386,134,61);
        title(label,'Name',names[id],-126,386,41,paper);
      }
      art.pic(label,'detail.tag',-33,406,91,36);
      title(label,'Type',heroes[id][1],-33,406,22,paper);
      jewel(label,id,8,406);
      if(hero) {
        const span=Math.min(170,hero.star*23.2);
        const badge=plate(label,'Level',101+span,33,372,new Color(23,31,56,238),8);
        badge.setPosition(-85+(101+span)/2,372);
        art.pic(label,'detail.level',-38,372,94,33);
        textAt(label,'LevelText','Lv. '+ hero.lv,-38,372,23,wine);
        stars(p,label,hero.star,hero.star,9+span/2,372,span/hero.star);
      }
    }
    const panel=pet?node(box,'PetSheet'):box;
    dossier({p,id,root:panel,layer,mode,ability,show,focus,cut:pet?376-petSheet:357.5-heroSheet});
  };
  show(0);
}

/** @param p 忍者或通灵兽页。@returns 无。按图鉴顺序展示已拥有、未获得、队伍和养成提示。 */
export function collection(p: Page): void {
  const pool = ids[p.tab];
  const hints = growthHints(p.s);
  const count = pool.filter(id => p.s.roster[id] || p.s.pets[id]).length;
  const start = p.top - 145;
  const h = Math.max(124.8, (p.top-p.bottom-dockHeight(p)-157.08) / 3);
  pool.forEach((id,i) => {
    const wide = pool.length % 2 && i === pool.length - 1;
    const w = wide ? 223 : 183;
    const x = wide ? 0 : i % 2 ? 95.5 : -95.5;
    const card = tap(p.root, 'Character' + id, x, start - h * (Math.floor(i / 2) + 0.5), w,h-1, () => detail(p,id));
    part(p,card,'card' + id,0,0,w,h-1);
    const hero = p.s.roster[id], pet = p.s.pets[id];
    if (!hero && !pet) {
      // 仅灰化绘马内窗。卡框已与头像合图，按木檐折线裁出第二层，不影响名签和锁。
      const crop=node(card,'Window');
      crop.getComponent(UITransform)!.setContentSize(w,h);
      crop.addComponent(Mask).type=Mask.Type.GRAPHICS_STENCIL;
      const g=crop.getComponent(Graphics)!;
      g.clear();
      g.moveTo(0,.403*h);
      g.lineTo(.435*w,.274*h);g.lineTo(.435*w,-.39*h);
      g.lineTo(-.435*w,-.39*h);g.lineTo(-.435*w,.274*h);
      g.close();g.fill();
      const image=part(p,crop,'card'+id,0,0,w,h-1);
      image.grayscale=true;
      image.color=new Color(130,130,135);
      p.art.pic(card,'trim.lock',0,2,41);
    }
    const name = plate(card,'Caption', w-12,32,-h*0.34,gold,6);
    plate(name,'Ink',w-14,30,0,new Color(20,20,36),6);
    const length=names[id].length*(p.tab?19.3:21.15);
    const level=hero?32+(hero.lv>=10?9:0):pet?25:0;
    const bar=Math.min(94.6,w-22-length-level-(level?6:3));
    const left=-(length+bar+level+(level?6:3))/2;
    alignCaption(title(name,'Name',names[id],left+length/2,0,p.tab?19:21,paper));
    if(level) alignCaption(textAt(name,'Level',hero?'Lv.'+hero.lv:pet.rank+'阶',left+length+3+level/2+(pet?bar+3:0),0,15.4,paper), true);
    stars(p,name,hero?.star || pet?.rank || 0,8,left+length+3+(hero?level+3:0)+bar/2,0,bar/8);
    if (p.s.team.includes(id) || p.s.pet === id) part(p,card,'team',w/2-31,h/2-23);
    if (hints.heroes.has(id) || hints.pets.has(id)) dot(p,card,10-w/2,h*0.32);
  });
  part(p,p.root,p.tab ? 'petTitle':'ninjaTitle',0,p.top-108);
  alignCaption(textAt(p.root,'Count',count+'/'+pool.length,p.tab?54:46,p.top-102,24), true);
}
