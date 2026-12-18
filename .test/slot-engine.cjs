const fs=require('fs');
const edit=(name,fn)=>fs.writeFileSync(name,fn(fs.readFileSync(name,'utf8').replaceAll('\r\n','\n')));
const cut=(t,a,b,sub='')=>{const i=t.indexOf(a),j=t.indexOf(b,i);if(i<0||j<0)throw Error(a);return t.slice(0,i)+sub+t.slice(j);};
edit('game.js',t=>t.replace('全队额外获得 35 点查克拉','公共查克拉增加 35 点').replace('全队4 秒','全队 4 秒'));
edit('ui.js',t=>cut(t,"    case 'starter':","    case 'nextRaid':")
.replace("startFight(s, stage, initialScroll)","startFight(s, stage)")
.replace('选一卷起手秘术。</p>\n    <div class="starterPick">${starterButtons()}</div>','普攻蓄力，转盘三连觉醒。</p>')
.replace('奥义 ${f.casts} 次　秘卷','转盘 ${f.spins} 次　觉醒 ${f.awakenings} 次　秘卷')
.replace('试试前排岩藏，抓准敌人蓄力时开启不动阵。','试试前排岩藏，及时转动战斗转盘。')
.replace('通灵值 <b>100</b>','<b>转盘通灵</b>').replace('通灵值蓄满后可召唤。','战斗转盘摇中头像时召唤。'));
edit('battle.js', t=>{
t=cut(t,'const starters','const waveHP',`// Combat reel positions are formation slots. Slot 3 is the pet, unlike the collection board.
const SLOT_STAR=4, AWAKEN_SECONDS=10, CHAKRA_MAX=100, BASIC_GAIN=12.5;
const reelStops=[.46,.72,.98];
const awakenNames=['红莲一闪','千樱乱舞','山河崩','幻蝶夜宴','天雷绝闪','万镜归一'];
const spiritFinish=['炎虎焚世','九尾流火','霜天狼啸','苍岚回春','金羽裂空'];
`);
t=t.replaceAll('奥义','忍者技能').replace('普攻击中额外获得 10 点查克拉。','每次普攻额外获得 4 点公共查克拉。')
.replace('通灵蓄力加快 60%，通灵威力提高 50%。','摇中通灵兽时威力提高 50%，返还 15 点查克拉。')
.replace('每次释放忍者技能，全队恢复 15 点查克拉。','每次释放忍者技能，恢复 10 点公共查克拉。')
.replace("  sun: [",`  time: ['气','长明','觉醒持续时间延长 4 秒。'],
  luck: ['灵','星引','每格出现万能星的概率从 12% 提升至 20%。'],
  double: ['影','双生','双连时，重复头像的两次技能威力提高 35%。'],
  sun: [`)
.replace("index, first = 'fire', rng", "index, rng")
.replace('slot, attacks: 0, energy: 40, action: null','slot, action: null')
.replace('charge: 30,','chakra:0, spins:0, chances:0, spin:null, result:null, awakenings:0, awakeUntil:0, activeTime:0,')
.replace('blessings: [0, 0, 0],\n    scrolls: [first]','scrolls: []').replace('    lock: 0,','')
.replace('    u.action = null;', '    u.action = null;')
.replace('  f.queue = [];','  f.queue = [];\n  f.enraged=false;');
t=cut(t,'function spinSeals','const living',`function gainChakra(f,amount){
 f.chakra+=amount;
 while(f.chakra>=CHAKRA_MAX){f.chances++;f.chakra-=CHAKRA_MAX;}
}
function isAwake(f){return f.activeTime<f.awakeUntil;}
function slotId(f,slot){return slot===3?f.pet:f.units[slot].id;}
function slotSkill(id){return id<6?heroes[id][2]:petInfo(id)[1];}
function finisher(id){return id<6?awakenNames[id]:spiritFinish[id-7];}
function resolveIcons(raw){
 // A star copies the first non-star. With two equal portraits that always makes a triple.
 const copy=raw.find(k=>k!==SLOT_STAR)??0;
 const icons=raw.map(k=>k===SLOT_STAR?copy:k);
 const triple=icons.every(k=>k===icons[0]);
 return {raw, icons,triple};
}
function startSpin(f){
 if(f.phase!=='battle'||f.chances<1||f.spin)return false;
 f.chances--;f.spins++;
 const star=f.scrolls.includes('luck')?.20:.12;
 const raw=Array.from({length:3},()=>{const r=f.rng();return r<star?SLOT_STAR:Math.min(3,Math.floor((r-star)*4/(1-star)));});
 f.spin={...resolveIcons(raw),start:f.activeTime,index:0,next:f.activeTime+reelStops[2],slot:-1};
 return true;
}
function spinStep(f){
 const r=f.spin,now=f.activeTime;
 if(!r||now<r.next)return;
 if(r.index===(r.triple?1:3)){f.spin=null;return;}
 const slot=r.icons[r.index],id=slotId(f,slot);
 if(!r.index){
   f.result=r;
   // All three skills use the mode at the time the last reel settles.
   r.enhanced=isAwake(f);
 }
 r.slot=r.index++;
 r.next=now+(r.triple?1.12:.72);
 const pair=!r.triple&&r.icons.filter(i=>i===slot).length===2;
 const power=(r.enhanced?1.8:1)*(pair&&f.scrolls.includes('double')?1.35:1);
 const u=slot===3?living(f.units)[0]:f.units[slot];
 const target=living(f.enemies)[0];
 const title=r.triple?finisher(id):slotSkill(id);
 f.events.push({type:slot===3?'summon':'cast',id,title,super:r.triple,enhanced:r.enhanced});
 const cast={slot,id,u,power,target,super:r.triple,enhanced:r.enhanced,impactAt:now+(r.triple?.48:.3)};
 if(slot!==3&&u.hp){
    u.action={start:f.time,target,ult:true,hit:f.time+(r.triple?.48:.3),end:f.time+.7};
    u.cd=Math.max(u.cd,f.time+.76);
 }
 // Keep the cast separate from melee. A fallen ally still answers its portrait as a spirit.
 f.pending=cast;
}
function castImpact(f,cast){
 const {slot,id,u,super:big,enhanced}=cast;
 const has=k=>f.scrolls.includes(k);
 const t=cast.target.hp?cast.target:living(f.enemies)[0];
 const amp=big?2.5:cast.power,atk=u.atk*amp;
 f.casts++;
 if(big){
    f.awakenings++;
    f.awakeUntil=f.activeTime+AWAKEN_SECONDS+(has('time')?4:0);
    const force=f.units.reduce((n,ally)=>n+ally.atk,0)*2.4;
    for(const v of living(f.enemies))hurt(f,u,v,force,'awakening',60);
 }
 if(slot===3){
   const value=f.value*amp*(has('pact')?1.5:1);
   if(has('pact'))gainChakra(f,15);
   if(id===9){
     f.freeze=f.time+(enhanced||big?4.5:3);
     for(const e of f.enemies){e.action=null;e.cd=f.freeze+.1;}
   }
   if(id===11)gainChakra(f,enhanced||big?55:35);
   if(id===10)healParty(f,value);
   else for(const v of living(f.enemies))hurt(f,u,v,value,'pet',22);
   if(enhanced&&!big)for(const v of living(f.enemies))hurt(f,u,v,value*.45,'storm');
   return;
 }
 f.ninjaCasts=(f.ninjaCasts||0)+1;
 if(id===1)healParty(f,atk*1.25);
 if(id===2)f.guard=f.time+(enhanced||big?5:3);
 if(id===3)f.weak=f.time+(enhanced||big?6:4);
 if(id===5)f.buff=f.time+(enhanced||big?6:4);
 if(id!==1)for(const v of living(f.enemies))
    hurt(f,u,v,atk*[2,0,1,1.4,v.hp<=v.max/2?2.8:1.8,1][id],'ult',28);
 if(enhanced&&!big){
   for(const v of living(f.enemies)){
     if(id===0)kindle(f,u,v);
     hurt(f,u,v,u.atk*1.2,id===4?'storm':'radiant',14);
   }
 }
 if(f.lastCaster!==u&&f.time-f.lastCast<=3)f.queue.push({at:f.time+.22,u,target:t,base:u.atk*(has('chain')?2:1),kind:'link'});
 f.lastCast=f.time;f.lastCaster=u;
 if(has('shade')||(has('echo')&&f.ninjaCasts%2===0)){
   for(let i=0;i<(has('echo')?2:1);i++)f.queue.push({at:f.time+.28+i*.24,u,target:t,base:u.atk*1.2,kind:'shadow'});
 }
 if(has('storm'))lightning(f,u,t);
 if(has('sun'))for(const v of living(f.enemies)){kindle(f,u,v);hurt(f,u,v,u.atk,'flame');}
 if(has('moon'))gainChakra(f,10);
}
`);
t=t.replace(' + f.blessings[1] * 0.1','').replace('      (1 + 0.12 * f.blessings[0]) *\n','');
t=cut(t,'      living(f.units).forEach((ally, i) =>', '  if (f.combo % 8',`    }
  }
  if(f.wave===10&&target.hp<=target.max*.5)f.enraged=true;
`);
t=cut(t,'const techniques','function impact');
t=cut(t,'  if (!a.ult) {','function stepFight',`  const awake=isAwake(f);
  hurt(f,u,t,u.atk*(awake?1.75:1),awake?'radiant':'cut',awake?14:8);
  if(awake)for(const v of living(f.enemies))hurt(f,u,v,u.atk*.45,'radiant',2);
  gainChakra(f,BASIC_GAIN+(has('focus')?4:0));
  if(has('fire')||has('flare'))kindle(f,u,t);
  if(has('bolt')&&++f.strikes%(t.burn>f.time?2:4)===0)lightning(f,u,t);
}
`);
t=cut(t,'    } else if (f.wave % 3','  for (const q of',`    } else draft(f);
    return;
  }
  f.activeTime+=dt;
  if(now-f.lastHit>2.5)f.combo=0;
  if(auto&&!f.spin&&f.chances)startSpin(f);
  spinStep(f);
  if(f.pending&&f.activeTime>=f.pending.impactAt){
    castImpact(f,f.pending);
    f.pending=null;
  }
`);
return t.replace('        impact(f, u, a);','        if(!a.ult)impact(f, u, a);').replace('f.awake\n','f.enraged\n').replace("(f.scrolls.includes('rush') ? 0.8 : 1)","(f.scrolls.includes('rush') ? 0.8 : 1)*(isAwake(f)?.76:1)");
});

