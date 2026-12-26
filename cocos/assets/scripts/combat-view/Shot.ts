import { ease } from './Field';
import { awakeningTiming } from '../domain/battle/BattleConfig';

/** HTML clanIntro 的映射为分镜位置，命中和回收由真实演出时钟决定。 */
const keys=[
  [],
  [[0,0],[.27,.065],[.59,.18],[.95,.66],[1.36,1.03],[1.64,1.14],[1.86,1.53],[2.18,1.76],[2.3,1.95]],
  [[0,0],[.72,.32],[1.16,.86],[1.8,1.8]],
  [[0,0],[.17,.073],[.39,.105],[.65,.35],[.99,.73],[1.18,.97],[1.42,1.15],[1.6,1.39],[1.89,1.76],[2.06,1.8],[2.1,1.85]],
  [[0,0],[.085,.052],[.205,.061],[.39,.1],[.52,.27],[.63,.44],[.78,.61],[1,.82],[1.13,1.02],[1.33,1.125],[1.5,1.35]],
  [[0,0],[.33,.075],[.61,.174],[.93,.58],[1.19,.82],[1.41,1.03],[1.61,1.25],[1.77,1.46],[2.07,1.74],[2.36,2.01],[2.45,2.1]],
];
const cuts=[
  [0,0,.88,.96],
  [1.806,1.999,.34,.66],
  [1.29,1.515,.42,.72],
  [.5,.83,.39,.63],
  [1.055,1.155,.215,.43],
  [.54,.94,.39,.69],
];

/** @param id 忍者编号。@param elapsed 现实秒。@returns 各角色专属的分镜时钟。 */
export function clanTime(id:number,elapsed:number) {
  const list=keys[id];
  for(let i=1;i<list.length;i++) {
    const [end,to]=list[i], [start,from]=list[i-1];
    if(elapsed<=end) return from+(to-from)*Math.max(0,(elapsed-start)/(end-start));
  }
  const [hit,beat]=list[list.length-1];
  return beat+(elapsed-hit);
}

// HTML 各分镜以原骨架的两秒片段采样。不同于战斗时钟，砸地时可停住，夜蝶返身时可折返。
const poses=[
  [],
  [[0,0],[.32,.16],[.53,.28],[.69,.42],[.83,.5],[.93,.62],[1.005,.715],[1.11,.85],[1.29,.995],[1.56,1.12],
    [1.67,1.21],[1.743,1.265],[1.807,1.31],[1.96,1.38],[2.28,1.435],[2.5,1.49],[2.73,1.63],[3.09,1.827],[3.4,2]],
  [[0,0],[.36,.16],[.69,.42],[.75,.51],[.85,.685],[1.02,.87],[1.15,.99],[1.27,1.105],[1.37,1.18],[1.45,1.245],
    [1.505,1.285],[1.53,1.31],[1.69,1.31],[1.8,1.36],[2.24,1.52],[2.66,1.83],[3,2]],
  [[0,.08],[.22,.42],[.42,.73],[.65,.93],[.84,1.03]],
  [[0,.04],[.27,.35],[.44,.43],[.62,.78],[.72,.844],[.94,1.1],[1.12,1.21]],
  [[0,.04],[.41,.485],[.86,.84],[1.3,1.05],[1.68,1.17],[1.97,1.202],[2.1,1.31],[2.28,1.41],[2.52,1.56],[2.98,1.96]],
  [[.73,1.13],[.806,1.245],[.872,1.31],[1.001,1.49]],
  [[1.15,.78],[1.241,.89],[1.295,.994],[1.42,1.084]],
  [[1.34,1.33],[1.77,1.43],[2,1.54],[2.55,1.93]],
];

/** @param id 演员编号。@param elapsed 觉醒实秒。@param quiet 减动模式。@param charge 保留雷牙切镜中的蓄力层。
 * @returns 按 tools/cocos/import-spine.cjs 的分段变速反查导入后的轨道秒数，只控制姿势。
 */
export function poseTime(id:number,elapsed:number,quiet:boolean,charge=false) {
  if(id>=7) return elapsed;
  const {hit,duration}=awakeningTiming(id);
  const t=id<3?elapsed:clanTime(id,elapsed);
  let pose=elapsed<.96?t*1.28:1.195+.351*Math.min(1,(t-.93)/(hit-20/60-.93));
  // thunderScene 的 cut 一开始就绘制俯冲姿势。1.125 秒才推进剑尖，之前停在起点。
  if(id===4&&!charge&&t>cuts[4][0]) {
    const dive=quiet?1:Math.min(1,Math.max(0,(t-1.125)/.225))**2;
    pose=1.228+.082*dive+(quiet?0:.11*ease(t,1.41,1.58));
  } else if(id>0) {
    const list=poses[id===3&&t>=.73?(t<1.15?6:t<1.44?7:8):id];
    pose=list[list.length-1][1];
    for(let i=1;i<list.length;i++) {
      const [end,to]=list[i],[start,from]=list[i-1];
      if(t>end) continue;
      pose=from+(to-from)*Math.max(0,(t-start)/(end-start));
      break;
    }
  }
  return pose<=1.31?pose*hit/1.31:hit+(pose-1.31)*(duration-hit)/.69;
}

/** @param id 忍者编号。@param elapsed 实秒。@returns 原版 set 的压暗强度，人物与场景单独渐变。 */
export function clanShade(id:number,elapsed:number) {
  const t=clanTime(id,elapsed),age=elapsed-awakeningTiming(id).hit;
  if(id===1) return .56-.24*ease(age,.18,.82);
  if(id===2) return .77;
  if(id===3) return .68+.26*(ease(t,1.48,1.79)-1+(1-Math.max(0,Math.min(1,age/.126)))**4);
  if(id===4) return .81;
  return .66+.18*ease(t,1.57,1.98);
}

/** @param id 觉醒者。@param elapsed 觉醒真实秒。@returns 原版专属场景显露比例，恰好为 1 时隐藏操作栏。 */
export function realmFraction(id:number,elapsed:number) {
  if (id>=7) return 1-ease(elapsed-1.31,-.52,-.12);
  if (id===0) return 1-ease(elapsed,.88,.96);
  return 1-ease(id<3?elapsed:clanTime(id,elapsed),cuts[id][0],cuts[id][1]);
}

const species:Record<number,number[]>={
  7:[1.08,187,132,.865,.56],
  9:[1.01,201,135,.797,.567],
  10:[1.04,177,141,.9,.538],
  11:[1.07,191,122,.819,.555],
};

/** @param id 通灵兽。@param big 觉醒。@param t 召唤秒。@param h 400 宽画布高度。@param quiet 减动。@returns 足底与体型。 */
export function spiritPlace(id:number,big:boolean,t:number,h:number,quiet:boolean) {
  const unit=Math.min(1,h/480);
  let x=122,y:number,z:number;
  if (id===8) {
    z=(big?.96:1.06)*unit;
    x=big?124:128;
    const lunge=!big||quiet?0:ease(t,1.16,1.42)-ease(t,1.59,1.92);
    y=Math.max(h*(big?.61:.548),120+z*(big?177:110))+lunge*h*.076;
  } else {
    const [size,clear,low,spirit,line]=species[id];
    y=line*h;
    z=Math.min((big?spirit:size)*unit,(y-h*.26-Math.max(0,526-h)*.088)/(big?clear:low));
  }
  const focus=big&&!quiet?ease(t,0,.36)*realmFraction(id,t):0;
  return {x:x+(185-x)*focus,y:y+h*.14*focus,z:z*(1+.54*focus)};
}

interface Head {worldX:number;worldY:number;a:number;b:number;c:number;d:number}

/** @param id 忍者。@param elapsed 演出秒。@param h 400 宽视高。@param quiet 减动。@param head 真实骨架的头骨。
 * @returns 眼神特写与战场姿势之间的根位置和放大倍率，不更改实际骨骼或技能时钟。
 */
export function closeShot(id:number,elapsed:number,h:number,quiet:boolean,head:Head,targetX:number,targetY:number) {
  const t=elapsed*1.28;
  if(id===0) {
    if(elapsed>=.96) {
      const at=Math.min(1,(elapsed-.93)/(1.41-20/60-.93));
      const px=quiet?targetX-79:-92+627*at;
      return {x:px,y:targetY+53-(px-targetX)*.17,z:at>=1?.0001:1.16};
    }
    const from=quiet?0:1-ease(t,.27,.56);
    const exit=quiet?0:ease(t,1.085,1.245);
    const z=Math.min(1,h/304)*(1.72+.07*ease(t,.87,1.09))*(1+from*(3.35+.5*ease(t,0,.32)));
    const pinX=(1-from)*(6+26*ease(t,1.16,1.46))+from*(head.worldX+7.5);
    const pinY=(1-from)*(-77+12*ease(t,1.16,1.4))+from*(-head.worldY-3.6);
    const x=192-11*ease(t,.56,.75)+from*(26-41*ease(t,.01,.36))+343*exit;
    const y=h*.568+(quiet?0:9*Math.cos(5.6*t)+63*exit);
    return {x:x-z*pinX,y:y-z*pinY,z};
  }
  const [, ,pull,end]=cuts[id];
  const look=quiet?.86:ease(elapsed,0,pull);
  const move=quiet?Number(elapsed<([0,.26,.32,.32,.17,.34][id]-.03+end)*.5):1-ease(elapsed,pull,end);
  const eyeX=[0,205,199,160,198,210][id]+move*[0,19-26*look,-18+21*look,27-19*look,-44+55*look,8-12*look][id];
  const eyeY=h*.566+move*[0,-4+5*look,8-12*look,-7,3-7*look,-9][id];
  const zoom=[0,8.5,7.35,7.9,8.2,6.74][id]+look*[0,-.6,.9,.74,1.15,-.21][id];
  const dx=[0,5.3,10,7.4,6.52,8.75][id],dy=[0,3.8,8,6.25,6.08,8.95][id];
  const pinX=head.worldX+head.a*dx+head.b*dy, pinY=head.worldY+head.c*dx+head.d*dy;
  const {x,y,z}=ninjaPlace(id,elapsed,h,quiet,targetX,targetY);
  return {x:x+(eyeX-zoom*pinX-x)*move,y:y+(eyeY+zoom*pinY-y)*move,z:z+(zoom-z)*move};
}

/** @param t 分镜秒。@param h 逻辑高度。@param quiet 减动。@returns 雷牙蓄力层独立的位置和倍率。 */
export function thunderCharge(t:number,h:number,quiet:boolean) {
  const rush=ease(t,.83,1.03),charge=ease(t,.14,.66);
  const z=quiet?1.47:Math.min(2.08,h/215)*(1+.94*rush);
  return {x:quiet?141:129-27*rush,y:h*.55+z*(64+27*rush)+Math.max(0,h-340)*.15*(charge-rush),z};
}

/** @param id 忍者。@param elapsed 实秒。@param h 400 宽视高。@param quiet 减动。@param x,y 命中目标中心。
 * @returns 揭幕后依角色计算的原版根位置，以战场坐标插值，不改变选敌与生命。
 */
function ninjaPlace(id:number,elapsed:number,h:number,quiet:boolean,x:number,y:number) {
  const t=clanTime(id,elapsed);
  const q=(a:number,b:number)=>ease(t,a,b);
  const floor=Math.min(.907*h,y+Math.min(68,.16*h));
  if(id===1) {
    const near=Math.min(2.79,h/206),pool=Math.min(h*.892,h*.61+143);
    const rise=ease(elapsed,.87,1.38),bridge=ease(elapsed,1.806,1.999),land=ease(elapsed,2.26,2.74);
    if(quiet) return bridge>.5?{x:88,y:floor,z:1.18}:{x:213,y:pool,z:Math.min(2.28,near-.18)};
    const arc=ease(elapsed,.94,1.26)-ease(elapsed,1.57,1.9);
    const spread=ease(elapsed,.86,1.18)-ease(elapsed,1.53,1.825);
    const scale=near+.25*(1-rise)-.23*arc;
    const foot=pool+18*rise;
    return {x:174-4*rise+71*spread-95*bridge,y:foot+8*arc+(floor-34*(1-land)-foot)*bridge,z:scale+(1.19-scale)*bridge};
  }
  if(id===2) {
    const land=Math.max(75,Math.min(126,x-191));
    const rise=ease(elapsed,.715,1.075),drop=ease(elapsed,1.27,1.53);
    const scale=Math.min(2.72,h*.58/100),peak=Math.min(2.31,h*.58/177);
    const zoom=quiet?peak:scale+(peak-scale)*rise;
    const px=quiet?Math.max(land,50*peak+8):146+rise*10;
    return {x:px+(land-px)*drop,y:h*.86+(floor-h*.86)*drop,z:zoom+(1.36-zoom)*drop};
  }
  if(id===3) {
    if(t<.73) {
      const split=q(.36,.71),z=quiet?1.45:Math.min(2.5,h/143)*(1.31-.48*split);
      return {x:quiet?130:140+64*split,y:h*.54+56*z,z};
    }
    for(const [at,dir] of [[.73,1],[1.15,-1]]) {
      if(t>=at&&t<=at+.29) {
        const u=q(at,at+.24);
        return {x:quiet?x-dir*87:x+dir*(u-.5)*514,y:y+67+(quiet?0:57-114*u),z:1.23};
      }
    }
    return {x:Math.max(56,x-143),y:floor,z:1.06};
  }
  if(id===4) {
    if(t<=cuts[4][0]) return thunderCharge(t,h,quiet);
    const dive=Math.min(1,Math.max(0,(t-1.125)/.225))**2,follow=q(1.41,1.58);
    // 原版 thunderScene 中，俯冲的轨迹控制剑尖。调用者用当前帧 edge 骨骼反算角色脚底。
    return {x:quiet?x:x-(1-dive)*(x+47)+follow*233,
      y:quiet?y:y-(1-dive)*h*.395+follow*h*.15,z:1.28};
  }
  const wide=q(.23,.94),z=quiet?1.26:(1-wide)*Math.min(2.82,h/130)+wide*1.26;
  return {x:quiet?77:171-92*wide,y:quiet?floor:h*.58+z*60+(floor-h*.58-z*60)*wide,z};
}
