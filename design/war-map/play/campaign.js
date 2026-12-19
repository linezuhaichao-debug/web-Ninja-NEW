/** 一次离线演练的生命周期。所有资源、战报与名次只存在于当前页面。 */
const Campaign=(()=>{
  /** 创建初始世界，side 指定本人的固定阵营，scenario 可模拟本里受围。 */
  function create(side=0,scenario='start'){
    const owners=Atlas.city.map(c=>c.base||scenario==='start'?Number(c.id>=6):1-side);
    const s={side,key:side*100,scenario,owners,age:Array(12).fill(0),holders:Array(12).fill(null),
      day:1,slot:0,squads:Array.from({length:3},(_,i)=>({force:2000,job:null,heroes:[i*3,i*3+1,i*3+2],pet:i})),
      get force(){return this.squads[this.slot].force},reserve:0,food:3000,medals:0,stock:0,inventory:{},materials:0};
    openDay(s);
    return s;
  }

  /** 开放新一夜的六座城，已招募储备与剩余兵力延续。 */
  function openDay(s){
    s.plan=Atlas.plan(s.owners,s.age);
    s.lists=Atlas.roster(s.plan.active,s.day);
    const central=s.plan.pairs[1].filter(i=>s.lists[i][s.side].length<Atlas.city[i].limit);
    s.phase='signup';s.city=central.find(i=>s.owners[i]===s.side)??central[0];
    s.signed=-1;s.battle=null;s.claimed=[];s.outcome=null;s.chosen=-1;s.location='field';s.slot=0;
    Expedition.open(s);
    s.speed=3;s.pause=false;s.gain=0;s.bonus=0;
  }

  /** 只切换当前操作对象，不能借切换中断任何行军或交战。 */
  function choose(s,i){
    if(!s.squads[i])return false;
    s.slot=i;if(s.battle)s.battle.focus=i;
    return true;
  }

  /** 提交报名或改报。失败返回原因并保持原报名记录，成功返回空字符串。 */
  function register(s,id){
    if(s.phase!=='signup')return '报名已经锁定';
    if(!s.plan.active.includes(id))return '本城今晚未开放';
    if(s.signed===id)return '已经报名本城';
    const next=s.lists[id][s.side];
    if(next.length>=Atlas.city[id].limit)return '本方名额已满，原报名保留';
    cancel(s);next.push(s.key);s.signed=id;s.city=id;
    return '';
  }
  /** 报名期撤销自己的名额，其余组织不受影响。 */
  function cancel(s){
    if(s.phase!=='signup'||s.signed<0)return false;
    const seats=s.lists[s.signed][s.side];
    s.lists[s.signed][s.side]=seats.filter(k=>k!==s.key);s.signed=-1;
    return true;
  }
  /** 报名锁定，创建玩家所在战场并直接入营。 */
  function lock(s){
    if(s.phase!=='signup'||s.signed<0)return false;
    Atlas.fillRosters(s.lists);
    s.phase='ready';s.city=s.signed;s.location='town';
    s.battle=Battle.create(s.city,s.lists[s.city],s.day,s);
    const free=s.squads.findIndex(q=>!q.job&&q.force>=1000);
    if(free>=0)choose(s,free);
    s.chosen=Math.floor(s.battle.towns.length/2);
    Battle.record(s.battle,'组织已集结，等待开战');
    return true;
  }
  /** 开战不代替玩家出征。模拟队伍依照同样规则逐秒行动。 */
  function start(s){
    if(s.phase!=='ready')return;
    s.phase='fight';s.location='town';Battle.record(s.battle,'城战开始，所有镇中立');
  }
  /** 只允许招募所增加玩家储备。返回是否成功。 */
  function recruit(s,n){
    if(!Number.isInteger(n)||n<=0||n%10||s.food<n/10)return false;
    s.food-=n/10;s.reserve+=n;return true;
  }
  /** 只在行营调兵，返回实际补入人数。 */
  function supply(s){
    const u=s.battle&&Battle.me(s.battle);
    if(s.squads[s.slot].job||(u&&(u.at>=0||u.to>=0)&&s.phase!=='end'))return 0;
    const n=Math.min(2000-s.force,s.reserve);
    s.squads[s.slot].force+=n;s.reserve-=n;
    return n;
  }
  /** 领取所有已解锁的里程碑，按阈值幂等，返回本次新增战勋。 */
  function claim(s){
    const points=s.battle?Battle.profile(s.battle).points:0;
    let n=0;
    for(const [goal,award] of Atlas.rewards){
      if(points>=goal&&!s.claimed.includes(goal)){n+=award;s.claimed.push(goal)}
    }
    s.medals+=n;return n;
  }

  /** 统一锁定六场归属。其余城池在此时按相同整秒算法补算，结果只入账一次。 */
  function settle(s){
    if(s.phase!=='fight'||s.battle.sec!==Battle.END)return;
    const settled=[];
    for(const id of s.plan.active){
      const b=id===s.signed?s.battle:Battle.create(id,s.lists[id],s.day);
      while(b.sec<Battle.END)Battle.tick(b);
      const r=Battle.result(b,s.owners[id]);
      r.original=s.owners[id];r.previous=s.holders[id];
      if(!b.city.base)s.owners[id]=r.winner;
      if(r.top!==null)s.holders[id]=r.top;
      else if(r.winner!==r.original)s.holders[id]=null;
      r.holder=s.holders[id];settled.push(r);
    }
    const own=settled.find(r=>r.id===s.signed);
    s.bonus=own.winner===s.side&&Battle.profile(s.battle).points>0?100:0;s.medals+=s.bonus;
    s.holders.forEach((key,i)=>{
      if(key===null)return;
      const n=Atlas.city[i].yield;s.inventory[key]=(s.inventory[key]||0)+n;if(key===s.key)s.gain+=n;
    });
    s.stock+=s.gain;
    s.age=s.age.map((a,i)=>s.plan.active.includes(i)?0:a+1);
    s.outcome={own,settled};s.phase='end';s.pause=true;
    // 结算分数取自封盘瞬间，随后双方同时离场，地图只保留最终旗帜和城池归属。
    for(const u of s.battle.units){if(!u.away){u.duel=null;Battle.home(s.battle,u,'战斗结束')}}
    s.battle.duels=[];Battle.record(s.battle,Atlas.factions[own.winner]+'赢得本城，战场已关闭');
  }
  /** 推进不超过剩余整秒，暂停由控制层管理。 */
  function advance(s,n){
    if(s.phase!=='fight')return;
    const end=Math.min(Battle.END,s.battle.sec+Math.floor(n));
    while(s.battle.sec<end){Expedition.tick(s);Battle.tick(s.battle)}
    if(end===Battle.END)settle(s);
  }
  /** 快进到个人下一场交战结束。若长时间没有敌人，在第 60 秒交还操作权。 */
  function step(s){
    if(s.phase!=='fight')return;
    const u=Battle.me(s.battle),force=u.force;
    if(u.to<0&&u.at<0)return;
    for(let i=0;i<60&&s.phase==='fight'&&force===u.force;i++)advance(s,1);
  }
  /** 翻到下一晚，补领未领战勋。演练发放当日军粮，忍众仍需主动招募。 */
  function next(s){
    if(s.phase!=='end')return;
    Expedition.complete(s);claim(s);s.day++;s.food+=3000;openDay(s);
  }
  return {create,choose,register,cancel,lock,start,recruit,supply,claim,advance,step,next};
})();
