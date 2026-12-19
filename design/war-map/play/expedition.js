/** 白天和夜间共用的野外沙盘。坐标为军略舆图百分比，时间为演练秒。 */
const Expedition=(()=>{
  const A=Atlas,D=Districts,{ids,kind,ship,key,label,code,plot,carriage}=D;
  // 抢滩榜使用泊位与席次生成独立演练名，避免同一批名字在每艘船上重复。
  const surnames='风月花水木羽白赤云松叶山川雾青秋星竹夜森岩柳鹤梅雪日雨春夏';
  const given='岚 枫 萤 千代 雁归 七叶 弥生 羽川 红枫 赤羽 百里 露 樱 影 风铃 蝶 云雀 霞 光 星野 拓 海斗 鸣 晴 凛 红叶 莲 音 天'.split(' ');
  const seats=5;
  const limits={scout:6,boss:2,cart:2,raid:2,wreck:3};
  const jobs=s=>s.squads.filter(q=>q.job);
  const assigned=(s,id)=>s.squads.findIndex(q=>q.job?.id===id);
  const busy=(s,i)=>{
    const u=s.battle&&Battle.me(s.battle,i);
    return !!(u&&(u.to>=0||u.at>=0));
  };
  /** 创建全新的抢滩榜。竞争者分批抵达，参加过的玩家离船后保留个人进度。 */
  function vessel(id,start=0){
    const west=kind(id)==='west',offset=D.ships.indexOf(id)*8;
    const names=Array.from({length:9},(_,i)=>i?surnames[(offset+i)%surnames.length]+given[Math.floor((offset+i)/surnames.length)]:'你');
    return {id,start,goal:west?360:540,total:0,last:0,done:false,
      crew:names.map((name,i)=>({name,i,side:i%2,pts:0,
        ready:i===0?Infinity:start+[0,18,40,33,68,78,109,124,145][i]+(west?0:7),first:Infinity,here:false,duel:null}))};
  }
  /** 每夜换日刷新次数与船只，货物、军粮和各编队的余兵由战季保留。 */
  function open(s){
    const f=s.field={sec:0,focus:null,risk:true,running:true,view:{x:50,y:50,z:1},filter:'all',army:0,
      seed:7359+s.day*17,clear:{},lastRaid:{},cooldown:{},log:[],routes:D.routes(s),
      runs:{scout:0,boss:0,cart:0,raid:0,wreck:0},boats:{}};
    // 不同船错峰靠岸。负秒只用于推演开图前已有的搬运进度，不推进个人委托。
    D.ships.forEach((id,i)=>{
      const start=-((i*37)%135),v=f.boats[id]=vessel(id,start);
      for(f.sec=start;f.sec<0;f.sec++)salvage(s,v);
    });
    f.sec=0;
  }
  function record(s,text){
    const f=s.field;f.log.unshift({sec:f.sec,text});
    if(f.log.length>50)f.log.pop();
  }
  function roll(f){
    f.seed=(Math.imul(f.seed,1664525)+1013904223)>>>0;return f.seed/4294967296;
  }
  /** 把一条折线路径上的总进度转换成可绘制的部队坐标。 */
  function along(path,ratio){
    const a=Math.min(1,Math.max(0,ratio))*(path.length-1);
    const k=Math.min(path.length-2,Math.floor(a));
    return path[k].map((v,i)=>v+(path[k+1][i]-v)*(a-k));
  }
  /** 每艘船按本方席位和本次退潮时刻判断，忽略当前所选队伍的兵力和个人次数。 */
  const aboard=v=>v.crew.filter(p=>!p.side&&p.here).length;
  function berth(s,id){
    const v=s.field.boats[id];
    if(v.done||v.start+419-s.field.sec<=plot(s,id).travel)return '来不及登船，等下一潮';
    if(aboard(v)>=seats)return '我方已满，换一艘船';
    if(assigned(s,id)>=0)return '此处已有本人的编队';
    return '';
  }
  /** 目标、次数、兵力和路程同时校验。返回空串代表可以下令。 */
  function reason(s,id,i=s.slot){
    const f=s.field,q=s.squads[i];
    const k=kind(id);
    if(!q||!k)return '无效目标';
    if(s.phase==='end')return '请进入下一夜';
    if(q.job||busy(s,i))return (i+1)+'队已在行动';
    if(q.force<1000)return '忍众不足，先补员';
    if(k==='cart'&&f.risk&&q.force<1100)return '前线护送至少 1,100 人';
    if(assigned(s,id)>=0)return '此处已有本人的编队';
    if(f.cooldown[id]>f.sec)return (f.cooldown[id]-f.sec)+' 秒后刷新';
    // 胜利才扣次数的任务也要预留当日名额，返程时已结算，不再占名额。
    const reserved=ship(id)||k==='cart'?0:jobs(s).filter(({job:j})=>kind(j.id)===k&&j.stage!=='back').length;
    if(f.runs[key(id)]+reserved>=limits[key(id)])return reserved?'今日剩余次数已预留':'今日次数已用完';
    if(ship(id))return berth(s,id);
    if(k==='raid'){
      const a=carriage(s,id);
      if(f.lastRaid[id]===a.round||a.pass<f.sec+plot(s,id).travel)return '等下一辆粮车';
    }
    return '';
  }
  /** 对固定目标下达出发令，发车时冻结路径、风险与持续时间。 */
  function send(s,id,i=s.slot){
    const err=reason(s,id,i);if(err)return err;
    const f=s.field,q=s.squads[i],p=plot(s,id);
    q.job={id,slot:i,path:p.path,travel:p.travel,start:f.sec,stage:'out',until:f.sec+p.travel,
      risk:f.risk,shortened:p.shortened,cargo:f.risk?180:100};
    if(kind(id)==='raid')f.lastRaid[id]=carriage(s,id).round;
    if(kind(id)==='cart')f.runs.cart++;
    f.running=true;
    record(s,(i+1)+'队出发 · '+code(id));return '';
  }
  /** 护送和已经开打的战斗不可取消。其余可以原路撤回，不产生新奖励。 */
  function canRecall(s,j){
    if(!j||kind(j.id)==='cart'||['back','fight'].includes(j.stage))return false;
    return !ship(j.id)||!s.field.boats[j.id].crew[0].duel;
  }
  function back(s,q,why){
    const j=q.job,f=s.field;
    if(ship(j.id)){const p=f.boats[j.id].crew[0];p.here=false;p.duel=null}
    j.ratio=j.stage==='out'?Math.min(1,(f.sec-j.start)/j.travel):1;
    j.stage='back';j.start=f.sec;j.until=f.sec+Math.max(1,Math.ceil(j.travel*j.ratio/2));
    record(s,(j.slot+1)+'队 · '+code(j.id)+' · '+why);
  }
  function recall(s){
    const q=s.squads[s.slot];if(!canRecall(s,q.job))return false;
    back(s,q,'主动撤回');return true;
  }
  /** 交手按当前忍众档位计算。满编遭遇同等对手的胜率为 50%。 */
  function duel(f,force){
    const [,loss,extra]=A.penalty(force),strength=(100-loss)/(100+extra);
    return roll(f)<strength/(1+strength);
  }
  /** 车队在行进中结算伏击，交战计入原路线时长。 */
  function convoy(s,q){
    const j=q.job,f=s.field,age=f.sec-j.start;
    if(j.risk&&age===30){
      if(f.clear[D.sites[j.id].city]>f.sec)record(s,'竹林已清，粮车安全过关');
      else{q.force-=100;j.cargo-=40;record(s,'遭遇叛忍 · 忍众 −100 · 军粮 −40')}
    }
    if(j.risk&&age===90&&q.force>=1000){
      const win=duel(f,q.force);q.force-=200;if(!win)j.cargo-=60;
      record(s,(win?'击退劫镖队':'货物被劫 · 军粮 −60')+' · 忍众 −200');
    }
    if(age>=j.travel){
      s.food+=j.cargo;record(s,(j.slot+1)+'队交付军粮 +'+j.cargo);q.job=null;
    }
  }
  /** 清剿、合剿与截镖分别经历出发、等候、战斗、回程，只有有效交手才扣忍众。 */
  function work(s,q){
    const j=q.job,f=s.field,id=j.id,k=kind(id);
    if(j.stage==='back'){if(f.sec>=j.until)q.job=null;return}
    if(k==='cart'){convoy(s,q);return}
    if(f.sec<j.until||j.stage==='ship')return;
    if(j.stage==='out'&&ship(id)){
      const v=f.boats[id];if(v.done){back(s,q,'货船已空');return}
      j.stage='ship';const p=v.crew[0];p.here=true;p.join=f.sec;p.first=Math.min(p.first,f.sec);return;
    }
    if(j.stage==='out'&&(k==='boss'||k==='raid')){
      j.stage='wait';j.until=k==='boss'?f.sec+20:carriage(s,id).pass;
      if(j.until>f.sec)return;
    }
    if(j.stage!=='fight'){j.stage='fight';j.until=f.sec+15;return}
    const pvp=k==='raid',loss=pvp?200:100;
    const won=pvp?duel(f,q.force):q.force>=(k==='boss'?1400:1000);
    q.force-=loss;
    if(!won){back(s,q,'战败 · 忍众 −'+loss);return}
    f.runs[k]++;
    if(k==='scout'){f.clear[D.sites[id].city]=f.sec+300;f.cooldown[id]=f.sec+45;s.food+=40}
    if(k==='boss'){s.materials+=12;f.cooldown[id]=f.sec+120}
    if(pvp)s.food+=60;
    back(s,q,(k==='scout'?'通路 5 分 · 军粮 +40':k==='boss'?'合剿 · 锻材 +12':'截获军粮 +60')+' · 忍众 −'+loss);
  }
  /** 单艘船的榜单按个人在场作业秒数排序，离开后仍保留进度。 */
  function rank(v){return v.crew.filter(p=>p.pts).sort((a,b)=>b.pts-a.pts||a.first-b.first||a.i-b.i)}
  function settle(s,v){
    const f=s.field,idx=assigned(s,v.id),list=rank(v),place=list.findIndex(p=>p.i===0)+1;
    const reward=v.total>=v.goal&&place>0&&place<=seats&&f.runs.wreck<3?(kind(v.id)==='west'?20:35):0;
    if(reward){s.materials+=reward;f.runs.wreck++}
    v.done=true;v.last=f.sec;v.reward=reward;
    // 满载的泊位最多空 6 秒；退潮或临近退潮时直接衔接下一艘。
    v.next=Math.min(v.start+420,f.sec+6);
    for(const p of v.crew){p.duel=null;p.here=false}
    const note=v.total<v.goal?'潮退，未满载':(place?'第 '+place+' 名':'未参加')+(reward?' · 锻材 +'+reward:' · 不扣次数');
    if(idx>=0||place)record(s,code(v.id)+'结算 · '+note);
    if(idx>=0&&s.squads[idx].job.stage!=='back')back(s,s.squads[idx],'返营');
  }
  /** 敌我从各自一侧登船，先到的攻方挑战作业时间最长的守方。空闲者每人每秒搬一份。 */
  function salvage(s,v){
    const f=s.field;
    if(v.done)return;
    const slot=assigned(s,v.id),q=s.squads[slot];
    for(const p of v.crew){
      if(p.i&&!p.here&&p.ready<=f.sec){p.here=true;p.first=Math.min(p.first,f.sec);p.join=f.sec}
      const d=p.duel;
      if(!d||d.end>f.sec)continue;
      const other=v.crew[d.other];
      const win=!p.i?duel(f,q.force):!other.i?!duel(f,q.force):roll(f)<.5;
      const loser=win?other:p;
      p.duel=null;other.duel=null;loser.here=false;
      if(loser.i)loser.ready=f.sec+42;
      if(!p.i||!other.i){
        q.force-=200;
        if(!loser.i||q.force<1000)back(s,q,(!loser.i?'争船战败':'兵力不足')+' · 忍众 −200');
        else record(s,code(v.id)+'守住船舷 · 忍众 −200');
      }
    }
    const idle=side=>v.crew.filter(p=>p.here&&!p.duel&&p.side===side);
    const def=idle(v.owner??0).sort((a,b)=>b.pts-a.pts||a.first-b.first);
    const atk=idle(1-(v.owner??0)).sort((a,b)=>(a.join??a.first)-(b.join??b.first));
    for(let i=0;i<Math.min(def.length,atk.length);i++){
      def[i].duel={other:atk[i].i,end:f.sec+15};atk[i].duel={other:def[i].i,end:f.sec+15};
    }
    for(const p of v.crew)if(p.here&&!p.duel){p.pts++;v.total++;v.owner=p.side}
    if(v.total>=v.goal||f.sec-v.start===419)settle(s,v);
  }
  /** 推进同一个世界秒。城战时由 Campaign.advance 逐秒调用，避免切换界面后重复走表。 */
  function tick(s){
    const f=s.field;f.sec++;
    for(const q of jobs(s))work(s,q);
    for(const id of D.ships){
      const v=f.boats[id];
      if(v.done&&f.sec>=v.next)f.boats[id]=vessel(id,f.sec);
      else if(!v.done)salvage(s,v);
    }
  }
  /** 换日前只结清在途委托，禁止任务被刷新复制或丢弃。 */
  function complete(s){
    const pending=()=>jobs(s).length||Object.values(s.field.boats).some(v=>!v.done&&v.crew[0].pts>0);
    for(let i=0;i<600&&pending();i++)tick(s);
  }
  return {open,tick,complete,plot,along,assigned,busy,reason,send,canRecall,recall,rank,ids,label,limits,key,ship,jobs,kind,carriage,berth,aboard,seats};
})();
