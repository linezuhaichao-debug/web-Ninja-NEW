/** 白天和夜间共用的野外沙盘。坐标为军略舆图百分比，时间为演练秒。 */
const Expedition=(()=>{
  const A=Atlas,ids=['scout','boss','cart','raid','west','east'];
  const labels=['竹林叛忍','山道头目','军粮护送','截敌粮车','浅滩商船','河口大船'];
  const ship=id=>id==='west'||id==='east';
  const label=id=>labels[ids.indexOf(id)];
  const lane=(s,id)=>s.side?A.mirror(id):id;
  const flip=(s,x,y)=>s.side?[100-x,100-y]:[x,y];
  const xy=(s,k)=>A.coords[lane(s,k)];
  const names=['你','千代','雁归','七叶','弥生','羽川','红枫','赤羽','百里'];
  const key=id=>ship(id)?'wreck':id;
  const limits={scout:6,boss:2,cart:2,raid:2,wreck:3};
  const jobs=s=>s.squads.filter(q=>q.job);
  const assigned=(s,id)=>s.squads.findIndex(q=>q.job?.id===id);
  const busy=(s,i)=>{
    const u=s.battle&&Battle.me(s.battle,i);
    return !!(u&&(u.to>=0||u.at>=0));
  };
  /** 创建全新的抢滩榜。竞争者分批抵达，参加过的玩家离船后保留个人进度。 */
  function vessel(id,start=0){
    const west=id==='west';
    return {id,goal:west?360:540,total:0,last:0,done:false,
      crew:names.map((name,i)=>({name,i,side:i===0||i%2?0:1,pts:0,
        ready:i===0?Infinity:start+[0,18,40,33,68,78,109,124,145][i]+(west?0:7),first:Infinity,here:false,duel:null}))};
  }
  /** 每夜换日刷新次数与船只，货物、军粮和各编队的余兵由战季保留。 */
  function open(s){
    s.field={sec:0,focus:'scout',risk:true,zoom:false,running:false,
      seed:7359+s.day*17,clear:0,lastRaid:-1,log:[],runs:{scout:0,boss:0,cart:0,raid:0,wreck:0},
      boats:{west:vessel('west'),east:vessel('east')}};
  }
  function record(s,text){
    const f=s.field;f.log.unshift({sec:f.sec,text});
    if(f.log.length>50)f.log.pop();
  }
  function roll(f){
    f.seed=(Math.imul(f.seed,1664525)+1013904223)>>>0;return f.seed/4294967296;
  }
  /** 两军的本里和补给线互为镜像。船位固定，丢掉前线城后从上一个连通驿站出发。 */
  function plot(s,id){
    const f=s.field,blue=!s.side,near=(id==='west')===blue;
    let line=[0],point,base=12;
    switch(id){
      case 'scout':point=flip(s,34,16.5);break;
      case 'boss':line=[0,2];point=flip(s,65.5,33.3);base=18;break;
      case 'raid':line=[0,3,7];point=flip(s,65.5,66.8);base=24;break;
      case 'cart':{
        const order=f.risk?[0,1,4]:[0,2],path=[xy(s,0)];
        for(const k of order.slice(1)){
          const to=xy(s,k);
          if(s.owners[lane(s,k)]!==s.side){
            // 路断时目的地收缩至首段失地前的己方哨站，保留本里保底订单。
            path.push(to.map((v,j)=>(v+path.at(-1)[j])/2));break;
          }
          path.push(to);
        }
        return {point:flip(s,65.5,16.5),path,travel:f.risk?120:90,from:lane(s,0),
          shortened:path.at(-1)!==xy(s,order.at(-1)),to:lane(s,order.at(-1))};
      }
      default:
        point=id==='west'?[34.5,49.8]:[65.5,49.8];
        line=near?[0,1,4]:[0,2,5];base=near?18:24;
    }
    let start=0;
    while(start+1<line.length&&s.owners[lane(s,line[start+1])]===s.side)start++;
    // 截击点在敌方粮道上，情报牌放在路边，避开前后两座城的点击区。
    const end=id==='raid'?along([xy(s,10),xy(s,7)],.5):point;
    return {point,path:line.slice(start).map(i=>xy(s,i)).concat([end]),from:lane(s,line[start]),
      travel:base+15*(line.length-start-1)};
  }
  /** 把一条折线路径上的总进度转换成可绘制的部队坐标。 */
  function along(path,ratio){
    const a=Math.min(1,Math.max(0,ratio))*(path.length-1);
    const k=Math.min(path.length-2,Math.floor(a));
    return path[k].map((v,i)=>v+(path[k+1][i]-v)*(a-k));
  }
  /** 目标、次数、兵力和路程同时校验。返回空串代表可以下令。 */
  function reason(s,id,i=s.slot){
    const f=s.field,q=s.squads[i];
    if(!q||!ids.includes(id))return '无效目标';
    if(s.phase==='end')return '请进入下一夜';
    if(q.job||busy(s,i))return (i+1)+'队已在行动';
    if(q.force<1000)return '忍众不足，先补员';
    if(id==='cart'&&f.risk&&q.force<1100)return '前线护送至少 1,100 人';
    if(assigned(s,id)>=0)return '此处已有本人的编队';
    if(f.runs[key(id)]>=limits[key(id)])return '今日次数已用完';
    if(ship(id)&&(f.boats[id].done||419-f.sec%420<=plot(s,id).travel))return '来不及登船，等下一潮';
    if(id==='raid'&&(f.lastRaid===Math.floor(f.sec/150)||f.sec%150+plot(s,id).travel>90))return '等下一辆粮车';
    return '';
  }
  /** 对固定目标下达出发令，发车时冻结路径、风险与持续时间。 */
  function send(s,id,i=s.slot){
    const err=reason(s,id,i);if(err)return err;
    const f=s.field,q=s.squads[i],p=plot(s,id);
    q.job={id,slot:i,path:p.path,travel:p.travel,start:f.sec,stage:'out',until:f.sec+p.travel,
      risk:f.risk,shortened:p.shortened,cargo:f.risk?180:100};
    if(id==='raid')f.lastRaid=Math.floor(f.sec/150);
    if(id==='cart')f.runs.cart++;
    f.running=true;
    record(s,(i+1)+'队出发 · '+label(id));return '';
  }
  /** 护送和已经开打的战斗不可取消。其余可以原路撤回，不产生新奖励。 */
  function canRecall(s,j){
    if(!j||j.id==='cart'||['back','fight'].includes(j.stage))return false;
    return !ship(j.id)||!s.field.boats[j.id].crew[0].duel;
  }
  function back(s,q,why){
    const j=q.job,f=s.field;
    if(ship(j.id)){const p=f.boats[j.id].crew[0];p.here=false;p.duel=null}
    j.ratio=j.stage==='out'?Math.min(1,(f.sec-j.start)/j.travel):1;
    j.stage='back';j.start=f.sec;j.until=f.sec+Math.max(1,Math.ceil(j.travel*j.ratio/2));
    record(s,(j.slot+1)+'队 · '+label(j.id)+' · '+why);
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
      if(f.clear>f.sec)record(s,'竹林已清，粮车安全过关');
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
    const j=q.job,f=s.field,id=j.id;
    if(j.stage==='back'){if(f.sec>=j.until)q.job=null;return}
    if(id==='cart'){convoy(s,q);return}
    if(f.sec<j.until||j.stage==='ship')return;
    if(j.stage==='out'&&ship(id)){
      const v=f.boats[id];if(v.done){back(s,q,'货船已空');return}
      j.stage='ship';const p=v.crew[0];p.here=true;p.join=f.sec;p.first=Math.min(p.first,f.sec);return;
    }
    if(j.stage==='out'&&(id==='boss'||id==='raid')){
      j.stage='wait';j.until=id==='boss'?f.sec+20:Math.floor(j.start/150)*150+90;
      if(j.until>f.sec)return;
    }
    if(j.stage!=='fight'){j.stage='fight';j.until=f.sec+15;return}
    const pvp=id==='raid',loss=pvp?200:100;
    const won=pvp?duel(f,q.force):q.force>=(id==='boss'?1400:1000);
    q.force-=loss;
    if(!won){back(s,q,'战败 · 忍众 −'+loss);return}
    f.runs[id]++;
    if(id==='scout'){f.clear=f.sec+300;s.food+=40}
    if(id==='boss')s.materials+=12;
    if(pvp)s.food+=60;
    back(s,q,(id==='scout'?'通路 5 分 · 军粮 +40':id==='boss'?'合剿 · 锻材 +12':'截获军粮 +60')+' · 忍众 −'+loss);
  }
  /** 单艘船的榜单按个人在场作业秒数排序，离开后仍保留进度。 */
  function rank(v){return v.crew.filter(p=>p.pts).sort((a,b)=>b.pts-a.pts||a.first-b.first||a.i-b.i)}
  function settle(s,v){
    const f=s.field,idx=assigned(s,v.id),list=rank(v),place=list.findIndex(p=>p.i===0)+1;
    const reward=v.total>=v.goal&&place>0&&place<=5&&f.runs.wreck<3?(v.id==='west'?20:35):0;
    if(reward){s.materials+=reward;f.runs.wreck++}
    v.done=true;v.last=f.sec;v.reward=reward;
    for(const p of v.crew){p.duel=null;p.here=false}
    const note=v.total<v.goal?'潮退，未满载':(place?'第 '+place+' 名':'未参加')+(reward?' · 锻材 +'+reward:' · 不扣次数');
    record(s,label(v.id)+'结算 · '+note);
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
        else record(s,label(v.id)+'守住船舷 · 忍众 −200');
      }
    }
    const idle=side=>v.crew.filter(p=>p.here&&!p.duel&&p.side===side);
    const def=idle(v.owner??0).sort((a,b)=>b.pts-a.pts||a.first-b.first);
    const atk=idle(1-(v.owner??0)).sort((a,b)=>(a.join??a.first)-(b.join??b.first));
    for(let i=0;i<Math.min(def.length,atk.length);i++){
      def[i].duel={other:atk[i].i,end:f.sec+15};atk[i].duel={other:def[i].i,end:f.sec+15};
    }
    for(const p of v.crew)if(p.here&&!p.duel){p.pts++;v.total++;v.owner=p.side}
    if(v.total>=v.goal||f.sec%420===419)settle(s,v);
  }
  /** 推进同一个世界秒。城战时由 Campaign.advance 逐秒调用，避免切换界面后重复走表。 */
  function tick(s){
    const f=s.field;f.sec++;
    if(f.sec%420===0)f.boats={west:vessel('west',f.sec),east:vessel('east',f.sec)};
    for(const q of jobs(s))work(s,q);
    for(const v of Object.values(f.boats))salvage(s,v);
  }
  /** 换日前只结清在途委托，禁止任务被刷新复制或丢弃。 */
  function complete(s){
    const pending=()=>jobs(s).length||Object.values(s.field.boats).some(v=>!v.done&&v.crew[0].pts>0);
    for(let i=0;i<600&&pending();i++)tick(s);
  }
  return {open,tick,complete,plot,along,assigned,busy,reason,send,canRecall,recall,rank,ids,label,limits,key,ship,jobs,xy};
})();
