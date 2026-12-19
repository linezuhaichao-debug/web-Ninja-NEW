/** 城内战局。按整秒结算。所有时间使用战场时间，与界面播放速度无关。 */
const Battle=(()=>{
  const END=1800;
  const titles=['流萤','朔夜','苍狼','墨雨','飞燕','飞白','夏风','岚刀','星痕','琥珀','秋月','影丸'];
  const me=(b,slot=b.focus)=>b.units.find(u=>u.self&&u.slot===slot);
  /** 每一编队独立占一个交战位，不按玩家合并。同一镇也能派出其余两队。 */
  const free=b=>b.units.filter(u=>u.self&&!u.away&&u.at<0&&u.to<0&&!u.duel&&u.force>=1000);
  /** 同一账号的贡献和战绩相加。奖励、榜单、胜方奖励均从同一本账读取。 */
  function profile(b){
    const sum={kills:0,deaths:0,points:0,stats:{}};
    for(const u of b.units)if(u.self){
      for(const key of ['kills','deaths','points'])sum[key]+=u[key];
      for(const [key,n] of Object.entries(u.stats))sum.stats[key]=(sum.stats[key]||0)+n;
    }
    return sum;
  }
  const at=(b,k)=>b.units.filter(u=>u.at===k);
  const rate=b=>[0,1].map(side=>b.towns.filter(t=>t.flag===side).length);
  const group=(b,side)=>b.guilds.filter(g=>g.side===side).sort((a,z)=>z.points-a.points||z.capture-a.capture||z.kills-a.kills||a.key-z.key);
  const recount=(b,t)=>{t.count=[0,0];for(const u of b.units)if(u.at===t.k)t.count[u.side]++};

  /** 创建单城的独立状态。名单为两方组织编号数组，hero 为空时模拟其他战场。 */
  function create(id,lists,day,hero){
    const city=Atlas.city[id];
    const personalCool={};
    const b={id,city,sec:0,focus:hero?.slot??0,score:[0,0],seed:924818+id*217+day*127,log:[],units:[],duels:[],guilds:[],
      order:-1,ordersFrom:hero?.key,own:hero?.side,meet:{},towns:city.towns.map((name,k)=>({name,k,progress:0,flag:-1,
      last:-1,count:[0,0],push:new Set()}))};
    lists.forEach((list,side)=>list.forEach((key,gid)=>{
      b.guilds.push({key,side,points:0,capture:0,kills:0});
      // 五支演练代表队中的前三支由本人指挥。城战与野外共享兵力记录，切图不复制部队。
      for(let n=0;n<5;n++){
        const self=key===hero?.key&&n<3,pack=self?hero.squads[n]:{force:2000};
        b.units.push({id:b.units.length,side,key,self,slot:n,name:self?(n+1)+'队':titles[(gid*5+n)%titles.length],portrait:self?n:(gid+n+side)%4,
          get force(){return pack.force},set force(v){pack.force=v},get away(){return !!pack.job},
          points:0,kills:0,deaths:0,streak:0,stats:{},cool:self?personalCool:{},at:-1,to:-1,duel:null,
          ready:(gid+n)%4,arrive:0,start:0,wait:0,support:false});
      }
    }));
    return b;
  }

  /** 固定种子的抽样使普通播放和跳过剩余时间得到同一战果。 */
  function random(b){b.seed=(Math.imul(b.seed,1664525)+1013904223)>>>0;return b.seed/4294967296}
  function record(b,text){b.log.unshift({sec:b.sec,text});if(b.log.length>100)b.log.pop()}

  /** 发兵需要空闲行营队伍。参数 k 是目标镇，成功时返回 true。 */
  function send(b,u,k){
    if(!b.towns[k]||u.away||u.at>=0||u.to>=0||u.duel||u.force<1000||b.sec>=END)return false;
    u.to=k;u.start=b.sec;u.arrive=b.sec+Atlas.eta(b.city,k,u.side,b.sec);u.streak=0;
    if(u.self)record(b,u.name+'从行营前往'+b.towns[k].name+'，行军 '+(u.arrive-u.start)+' 秒');
    return true;
  }

  /** 携余兵返回行营，清除本次驻守资格。进行中的交战不可手动退出。 */
  function home(b,u,why){
    if(u.duel)return false;
    const t=b.towns[u.at];
    // 模拟成员回营后的选队、补员和重新下令时间。玩家始终自己决定下一次出发。
    u.at=-1;u.to=-1;u.ready=b.sec+8+Math.floor(random(b)*29);u.support=false;
    if(t){t.push.delete(u.id);recount(b,t)}
    if(u.self)record(b,u.name+why+'，携 '+u.force+' 忍众回到行营');
    return true;
  }

  /** 模拟其他成员自行选镇。己方有两个已响应集结的队友，其余队伍参考战况和在途人数。 */
  function deployBots(b){
    for(const u of b.units){
      if(u.self||u.to>=0||u.duel)continue;
      if(u.at>=0){
        const t=b.towns[u.at];
        if(t.flag===u.side&&!t.count[1-u.side]&&b.sec-u.wait>12&&random(b)<.04)home(b,u,'换防');
        continue;
      }
      if(u.ready>b.sec)continue;
      // 代表队由后台模型补足，永远不修改玩家的储备、招募或出征状态。
      u.force=2000;
      let k=b.order;
      if(u.key!==b.ordersFrom||k<0){
        let best=-Infinity;
        for(const t of b.towns){
          const incoming=b.units.filter(v=>v.to===t.k&&v.side===u.side).length;
          const value=random(b)*5+(t.flag===u.side?-1:1)+Math.min(2,t.count[1-u.side])-
            (t.count[u.side]+incoming)*1.2-Atlas.eta(b.city,t.k,u.side,b.sec)/13;
          if(value>best){best=value;k=t.k}
        }
      }
      send(b,u,k);
    }
  }

  /** 贡献同时记入阵营内的组织账本。kind 为来源，key 为可选的同镇冷却标识。 */
  function add(b,u,kind,n,key){
    if(key&&(u.cool[key]??-60)>b.sec-60)return;
    if(key)u.cool[key]=b.sec;
    const g=b.guilds.find(x=>x.key===u.key);
    g.points+=n;u.points+=n;u.stats[kind]=(u.stats[kind]||0)+n;
    if(kind==='夺镇')g.capture+=n;
    if(kind==='击败')g.kills++;
  }

  /** 同镇按候战先后两两配对，每场固定 15 秒。 */
  function pair(b,t){
    if(!t.count[0]||!t.count[1])return;
    const line=[[],[]];
    for(const u of at(b,t.k))if(!u.duel)line[u.side].push(u);
    for(const list of line)list.sort((a,z)=>a.wait-z.wait||a.id-z.id);
    for(let i=0;i<Math.min(line[0].length,line[1].length);i++){
      const a=line[0][i],z=line[1][i];
      const d={team:[a.id,z.id],start:b.sec,k:t.k,defend:t.flag};
      b.duels.push(d);a.duel=d;z.duel=d;
      if(a.self||z.self)record(b,t.name+'遭遇 '+(a.self?z.name:a.name)+'，开始交战');
    }
  }

  /** 由当前忍众衰减估算队伍强度。原型使用对战抽样，不改动正式战斗系统。 */
  function power(u){
    const [,loss,burden]=Atlas.penalty(u.force);
    return (100-loss)/(100+burden);
  }

  /** 判定一场有效交战，逐一扣兵并落实战败或三连胜回营。 */
  function finishDuel(b,d){
    const [a,z]=d.team.map(i=>b.units[i]),t=b.towns[d.k];
    const win=random(b)*(power(a)+power(z))<power(a)?a:z,lose=win===a?z:a;
    const key=(a.self?'me':a.id)+'-'+(z.self?'me':z.id),valid=(b.meet[key]??-60)<=b.sec-60;
    if(valid)b.meet[key]=b.sec;
    const self=[a,z].find(u=>u.self),before=self?.points;
    for(const u of [a,z]){
      u.duel=null;u.force-=200;u.wait=b.sec;
      if(valid){
        add(b,u,'交战',5);
        if(u.support)add(b,u,'支援',5,'s'+t.k);
        if(u===win){
          add(b,u,'击败',5);
          if(t.flag===u.side&&d.defend===u.side)add(b,u,'防守',10,'d'+t.k);
        }
        u.support=false;
      }
    }
    win.kills++;win.streak++;lose.deaths++;
    if(self)record(b,self.name+'在'+t.name+(win.self?'击败 '+lose.name:'败给 '+win.name)+' · 忍众 −200 · 贡献 +'+(self.points-before));
    home(b,lose,'战败');
    if(win.force<1000||win.streak>=3)home(b,win,win.force<1000?'兵力不足':'三连胜');
  }

  /** 双向旗帜从 −30（伊贺）到 +30（甲贺）。过零先拆旗，多出的进度继续计入新方。 */
  function capture(b,t){
    const diff=t.count[0]-t.count[1];if(!diff)return;
    const side=diff>0?0:1;
    const boost=b.city.type===5&&Atlas.middle(b.city,t.k)&&b.sec%120<30?2:1;
    const step=Math.sign(diff)*Math.min(Math.abs(diff),3)*boost;
    const old=t.progress;
    t.progress=Math.max(-30,Math.min(30,old+step));
    if(t.progress===old)return;
    if(t.flag!==side)for(const u of at(b,t.k))if(u.side===side)t.push.add(u.id);
    if((t.flag===0&&t.progress<=0)||(t.flag===1&&t.progress>=0)){
      t.flag=-1;record(b,t.name+'守旗被拆，暂停计分');
    }
    if(Math.abs(t.progress)!==30)return;
    if(t.flag!==side){
      const first=t.last<0;
      t.flag=t.last=side;
      let personal=0;
      for(const u of at(b,t.k)){
        if(u.side!==side||!t.push.has(u.id))continue;
        const before=u.points;add(b,u,'夺镇',first?10:15,'c'+t.k);
        if(u.self)personal=u.points-before;
      }
      record(b,Atlas.factions[side]+(first?'首占':'夺下')+t.name+(personal?' · 贡献 +'+personal:''));
    }
    t.push.clear();
  }

  /** 推进一秒。积分对应已经过去的区间，战斗和抵达改变下一秒的状态。 */
  function tick(b){
    if(b.sec>=END)return;
    for(const t of b.towns)if(t.flag>=0)b.score[t.flag]++;
    b.sec++;
    for(const u of b.units)if(u.to>=0&&u.arrive<=b.sec){
      u.at=u.to;u.to=-1;u.wait=b.sec;
      // 以本秒抵达前的敌军为准，同时到达空镇不因遍历顺序产生支援奖励。
      u.support=b.towns[u.at].count[1-u.side]>0;
      if(u.self)record(b,u.name+'已抵达'+b.towns[u.at].name);
    }
    b.duels=b.duels.filter(d=>{if(b.sec-d.start<15)return true;finishDuel(b,d);return false});
    for(const t of b.towns){recount(b,t);capture(b,t);if(b.sec<END)pair(b,t)}
    if(b.sec<END)deployBots(b);
  }

  /** 胜方由阵营积分、终场镇数、原属方依次决定。双方零分时不授予新城主。 */
  function result(b,original){
    const counts=rate(b),diff=b.score[0]-b.score[1]||counts[0]-counts[1];
    const scored=b.score[0]+b.score[1]>0;
    const winner=!scored||!diff?original:diff>0?0:1;
    const top=group(b,winner)[0];
    return {id:b.id,winner,score:b.score.slice(),counts,scored,top:scored&&top?.points?top.key:null};
  }
  return {END,create,send,home,tick,me,free,profile,rate,group,result,record,at};
})();
