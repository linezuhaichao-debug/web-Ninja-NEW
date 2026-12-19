/** 白天和夜间共用的野外沙盘。坐标为军略舆图百分比，时间为演练秒。 */
const Expedition=(()=>{
  const A=Atlas,D=Districts,{ids,kind,relic,key,label,code,plot,carriage}=D;
  // 占领榜按地图位置和席次生成演练名，每个争夺点独立统计个人贡献。
  const surnames='风月花水木羽白赤云松叶山川雾青秋星竹夜森岩柳鹤梅雪日雨春夏';
  const given='岚 枫 萤 千代 雁归 七叶 弥生 羽川 红枫 赤羽 百里 露 樱 影 风铃 蝶 云雀 霞 光 星野 拓 海斗 鸣 晴 凛 红叶 莲 音 天'.split(' ');
  const seats=5;
  const limits={scout:6,boss:2,cart:2,raid:2,relic:3};
  const jobs=s=>s.squads.filter(q=>q.job);
  const assigned=(s,id)=>s.squads.findIndex(q=>q.job?.id===id);
  const busy=(s,i)=>{
    const u=s.battle&&Battle.me(s.battle,i);
    return !!(u&&(u.to>=0||u.at>=0));
  };
  /** 按秘藏编号与开始秒数创建独立占领记录。离场保留本轮个人进度。 */
  function contest(id,start=0){
    const grade=D.grades[kind(id)],offset=D.relics.indexOf(id)*8;
    // 以 4、6、8 支模拟队区分争夺热度。真实席位上限不因品质改变。
    const count={cache:4,vault:6,shrine:8}[kind(id)];
    const names=Array.from({length:count+1},(_,i)=>i?surnames[(offset+i)%surnames.length]+given[Math.floor((offset+i)/surnames.length)]:'你');
    return {id,start,goal:grade.goal,total:0,last:0,done:false,
      units:names.map((name,i)=>({name,i,side:i%2,pts:0,
        ready:i===0?Infinity:start+[0,47,18,79,48,112,90,165,138][i]+(grade.travel-18)*2,first:Infinity,here:false,duel:null}))};
  }
  /** 每日刷新次数与野外争夺，已有军粮、锻材和忍众沿用上一日。 */
  function open(s){
    s.section='field';
    const f=s.field={sec:0,focus:null,risk:true,running:true,view:Camera.district(s.city),filter:'all',army:0,
      seed:7359+s.day*17,clear:{},lastRaid:{},cooldown:{},log:[],routes:D.routes(s),
      runs:{scout:0,boss:0,cart:0,raid:0,relic:0},relics:{}};
    // 开场时各处秘藏已被不同队伍发现。负秒用于生成首次进入地图时的占领状态。
    D.relics.forEach((id,i)=>{
      const start=-((i*37)%150),v=f.relics[id]=contest(id,start);
      for(f.sec=start;f.sec<0;f.sec++)occupy(s,v);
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
  /** 按本方驻守位和秘藏消失时间判断，忽略当前所选队伍的兵力和个人次数。 */
  const guards=v=>v.units.filter(p=>!p.side&&p.here).length;
  function entry(s,id){
    const v=s.field.relics[id];
    if(v.done||v.start+419-s.field.sec<=plot(s,id).travel)return '来不及抵达，另选秘藏';
    if(guards(v)>=seats)return '我方驻守位已满';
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
    const reserved=relic(id)||k==='cart'?0:jobs(s).filter(({job:j})=>kind(j.id)===k&&j.stage!=='back').length;
    if(f.runs[key(id)]+reserved>=limits[key(id)])return reserved?'今日剩余次数已预留':'今日次数已用完';
    if(relic(id))return entry(s,id);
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
    return !relic(j.id)||!s.field.relics[j.id].units[0].duel;
  }
  function back(s,q,why){
    const j=q.job,f=s.field;
    if(relic(j.id)){const p=f.relics[j.id].units[0];p.here=false;p.duel=null}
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
    if(f.sec<j.until||j.stage==='occupy')return;
    if(j.stage==='out'&&relic(id)){
      const v=f.relics[id];if(v.done){back(s,q,'秘藏已结算');return}
      j.stage='occupy';const p=v.units[0];p.here=true;p.join=f.sec;p.first=Math.min(p.first,f.sec);return;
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
  /** 按累计有效占领秒数排序，依次比较首次到场时间及固定编号。 */
  function rank(v){return v.units.filter(p=>p.pts).sort((a,b)=>b.pts-a.pts||a.first-b.first||a.i-b.i)}
  function settle(s,v){
    const f=s.field,idx=assigned(s,v.id),list=rank(v),place=list.findIndex(p=>p.i===0)+1;
    const grade=D.grades[kind(v.id)];
    const won=v.total>=v.goal&&place>0&&place<=seats&&f.runs.relic<limits.relic;
    const reward=won?grade.materials:0;
    if(won){s.materials+=reward;s.food+=grade.food;f.runs.relic++}
    v.done=true;v.last=f.sec;v.reward=reward;
    // 每 10 秒只补已经结束的秘藏，进行中的榜单不重置。
    v.next=(Math.floor(f.sec/10)+1)*10;
    for(const p of v.units){p.duel=null;p.here=false}
    const note=v.total<v.goal?'封印消散，进度不足':(place?'第 '+place+' 名':'未参加')+(reward?' · 锻材 +'+reward+' · 军粮 +'+grade.food:' · 不扣次数');
    if(idx>=0||place)record(s,code(v.id)+'结算 · '+note);
    if(idx>=0&&s.squads[idx].job.stage!=='back')back(s,s.squads[idx],'返营');
  }
  /** 先到的攻方挑战贡献最高的守方。未被牵制的队每秒增加 1 点个人和公共占领进度。 */
  function occupy(s,v){
    const f=s.field;
    if(v.done)return;
    const slot=assigned(s,v.id),q=s.squads[slot];
    for(const p of v.units){
      if(p.i&&!p.here&&p.ready<=f.sec){p.here=true;p.first=Math.min(p.first,f.sec);p.join=f.sec}
      const d=p.duel;
      if(!d||d.end>f.sec)continue;
      const other=v.units[d.other];
      const win=!p.i?duel(f,q.force):!other.i?!duel(f,q.force):roll(f)<.5;
      const loser=win?other:p;
      p.duel=null;other.duel=null;loser.here=false;
      if(loser.i)loser.ready=f.sec+42;
      if(!p.i||!other.i){
        q.force-=200;
        if(!loser.i||q.force<1000)back(s,q,(!loser.i?'夺宝战败':'兵力不足')+' · 忍众 −200');
        else record(s,code(v.id)+'守住秘藏 · 忍众 −200');
      }
    }
    const idle=side=>v.units.filter(p=>p.here&&!p.duel&&p.side===side);
    const def=idle(v.owner??0).sort((a,b)=>b.pts-a.pts||a.first-b.first);
    const atk=idle(1-(v.owner??0)).sort((a,b)=>(a.join??a.first)-(b.join??b.first));
    for(let i=0;i<Math.min(def.length,atk.length);i++){
      def[i].duel={other:atk[i].i,end:f.sec+15};atk[i].duel={other:def[i].i,end:f.sec+15};
    }
    // 最后一秒按抵达顺序分配剩余进度，个人累计量之和与总进度始终一致。
    const free=v.units.filter(p=>p.here&&!p.duel).sort((a,b)=>a.join-b.join||a.i-b.i);
    for(const p of free.slice(0,v.goal-v.total)){p.pts++;v.total++;v.owner=p.side}
    if(v.total>=v.goal||f.sec-v.start>=419)settle(s,v);
  }
  /** 推进同一个世界秒。城战时由 Campaign.advance 逐秒调用，避免切换界面后重复走表。 */
  function tick(s){
    const f=s.field;f.sec++;
    for(const q of jobs(s))work(s,q);
    for(const id of D.relics){
      const v=f.relics[id];
      if(v.done&&f.sec>=v.next)f.relics[id]=contest(id,f.sec);
      else if(!v.done)occupy(s,v);
    }
  }
  /** 换日前只结清在途委托，禁止任务被刷新复制或丢弃。 */
  function complete(s){
    const pending=()=>jobs(s).length||Object.values(s.field.relics).some(v=>!v.done&&v.units[0].pts>0);
    for(let i=0;i<600&&pending();i++)tick(s);
  }
  return {open,tick,complete,plot,along,assigned,busy,reason,send,canRecall,recall,rank,ids,label,limits,key,relic,jobs,kind,carriage,entry,guards,seats};
})();
