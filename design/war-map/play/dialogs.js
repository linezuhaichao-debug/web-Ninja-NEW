/** 弹层都是可重复打开的视图。打开时冻结演练时钟，关闭后沿用原有速度。 */
const Panels=(()=>{
  const A=Atlas,B=Battle;
  const {btn,img,bar,badge,seats,hero,available,forceInfo,clock,coaching,num}=Screen;
  const row=(a,b)=>`<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const note=t=>`<p class="muted">${t}</p>`;
  const section=t=>`<h3>${t}</h3>`;
  const ok=(a,t,disable=false)=>btn(a,t,'gold fill',disable);
  const pair=(left,right)=>`<div class="actions">${left+right}</div>`;
  const infoKey=(s,id)=>s.holders[id]===null?'尚无驻城组织':A.guild(s.holders[id])+' · '+A.chief(s.holders[id],s.key);

  /** 组织报名情报，同时用于预览和确认改报。 */
  function cityInfo(s,confirm){
    const c=A.city[s.city],id=c.id,open=s.plan.active.includes(id),signed=s.signed===id;
    const can=s.phase==='signup'&&open&&seats(s,id,s.side)<c.limit;
    const enemy=s.plan.enemy[id].map(i=>A.names[i]).join('、');
    const order=s.owners[id]===s.side?'防守':'进攻';
    const result=s.outcome?.settled.find(r=>r.id===id);
    const action=s.signed>=0?'确认改报':'确认报名';
    return [confirm?'组织'+(s.signed>=0?'改报':'报名'):c.name+' · 情报',
      `<div class="focus">${badge(s.owners[id])}<h2>${c.name}</h2><b>${A.fronts[c.lane]} · ${c.towns.length}镇 · ${result?'已结算':open?order:'休战'}</b></div>`+
      (confirm?note(A.guild(s.key)+'全体成员将进入此城。'+(s.signed>=0?'原报名「'+A.names[s.signed]+'」将同时释放。':'19:55 前可随时改报。')):'')+
      row('当晚地形',c.feature)+note('每两分钟的前 30 秒，'+c.effect+'。')+
      row('驻城收益',c.yield+' 军需 / 夜')+row('驻城组织',infoKey(s,id))+
      (result?row('本城胜方',A.factions[result.winner]+'　'+result.score.join(' ∶ ')):s.outcome?note('本城今晚休战。'):enemy?note('相邻敌城　'+enemy):note('后方城，暂无相邻敌城。'))+
      (open?`<div class="columns">${[0,1].map(side=>`<div><b>${badge(side)}${A.factions[side]}　${seats(s,id,side)}/${c.limit}</b>${s.lists[id][side].map(k=>`<p class="${k===s.key?'mine':''}">${A.guild(k)}${k===s.key?' · 我':''}</p>`).join('')}</div>`).join('')}</div>`:'')+
      (!confirm&&!s.battle?btn('preview','查看城内 · '+c.towns.length+' 镇','link fill'):'')+
      (s.battle?ok('return','返回'+A.names[s.signed]+'战场'):s.phase==='signup'&&signed?pair(btn('cancel','撤销报名','jade'),btn('lock','进入备战','gold')):can?ok(confirm?'confirm':'register',confirm?action:'报名此城'):ok('close',open&&s.phase==='signup'?'本方名额已满':'知道了'))];
  }
  /** 战线清单以双方共用的名单为准。 */
  function list(s){
    if(s.outcome)return results(s);
    return ['今晚六城',note('点城名定位。名额分阵营计算，显示本方已报组织数。')+
      s.plan.pairs.map((pair,i)=>section(A.fronts[i]+' · '+(i===1?'大城':'小城'))+
        pair.map(id=>btn('city:'+id,badge(s.owners[id])+`<b>${A.names[id]}</b><span>${s.owners[id]===s.side?'防守':'进攻'}</span><span>${s.signed===id?'已报名':seats(s,id,s.side)+' / '+A.city[id].limit}</span>›`,'listBtn')).join('')).join('')+
      note(s.plan.secrets.length?'本夜有 '+s.plan.secrets.length+' 条秘密忍道。紫色虚线连接本里和反攻目标。':'每线优先一攻一守。仅剩一座可攻边城时自动开启秘密忍道。')+
      (s.phase==='signup'&&s.signed>=0?btn('signed','返回报名城 · '+A.names[s.signed],'jade fill'):'')];
  }

  /** 招募储备和调入部队是两次不同的操作。 */
  function supply(s){
    const u=hero(s),outside=!!s.squads[s.slot].job,away=outside||s.phase==='fight'&&(u.at>=0||u.to>=0);
    const n=Math.min(s.reserve,2000-s.force);
    return ['忍众招募所',FieldPanels.picker(s,'chooseSupply')+row((s.slot+1)+'队在役忍众',num(s.force)+' / 2,000')+bar(s.force,2000,s.force<1600?'red':'')+
      note(forceInfo(s.force)+'。清剿扣 100，对玩家交战扣 200。三队共用储备。')+
      row('个人储备',num(s.reserve)+' 人')+row('军粮',num(s.food))+
      section('一　招募到储备')+note('只有招募所能获取忍众。1 军粮招募 10 人。')+
      pair(btn('hire:1000','招募 1,000','jade',s.food<100),btn('hire:2000','招募 2,000','jade',s.food<200))+
      (s.food<100?note('本夜军粮不足。可以清剿、护送补充，次日演练补发 3,000 军粮。'):'')+
      section('二　行营补员')+ok('supplyNow',away?'回营后可补员':s.force===2000?'队伍已满编':n?'补入 '+n+' 忍众':'请先招募忍众',away||!n)+
      (outside?btn('locate:'+s.slot,'查看外勤','link fill'):away&&!u.duel?btn('recall','撤回行营','link fill'):'')];
  }
  /** 选镇详情，预览和出征使用相同的地形计时函数。 */
  function town(s,dispatch){
    const c=A.city[s.city],b=s.battle,k=s.chosen,sec=b?.sec||0,t=b?.towns[k];
    const side=s.side,eta=A.eta(c,k,side,sec),enemy=A.eta(c,k,1-side,sec);
    const owner=t?.flag>=0?A.factions[t.flag]:'中立';
    const next=sec%120;
    const here=b?.units.filter(v=>v.self&&(v.at===k||v.to===k))||[];
    return [dispatch?'派遣部队':c.towns[k]+' · 镇情',
      row('目的地',c.name+' · '+c.towns[k])+row('旗帜归属',owner)+
      (t?row('镇上编队','甲 '+t.count[0]+'　伊 '+t.count[1])+row('夺旗进度',t.progress===0?'中立':A.factions[t.progress>0?0:1]+' '+Math.abs(t.progress)+' / 30'):'')+
      (dispatch?'':here.map(v=>row(v.name+' · '+s.squads[v.slot].heroes.map(h=>Formation.heroes[h]).join('、'),v.to===k?'行军中':v.duel?'交战中':'驻守中')).join(''))+
      row('行营出发','我方 '+eta+' 秒 · 敌方 '+enemy+' 秒')+
      note(c.feature+' · '+c.effect+'。'+(next<30?'本轮还剩 '+(30-next)+' 秒。':(120-next)+' 秒后再次开启。'))+
      (dispatch?Formation.summary(s,s.slot)+row('出征兵力',num(s.force)+' / 2,000')+note(forceInfo(s.force)+'。各队分别交战、扣兵。')+
        pair(btn('lineup','调整阵容','jade'),btn('send','本队 · '+eta+'秒','gold',s.force<1000))+
        (B.free(b).length>1?btn('sendAll',B.free(b).length+' 支空队齐赴'+c.towns[k],'jade fill'):''):
        note('按到场队数计算优势，最多每秒推进 3 格。同一个人可派三队到同一镇。')+
        (s.phase==='fight'&&!hero(s).away&&hero(s).to<0&&hero(s).at<0?ok('dispatch','派遣部队'):ok('close','返回地图')))];
  }

  /** 个人里程碑与胜负分离，收益显示实际可领数量。 */
  function merit(s){
    const u=s.battle&&B.profile(s.battle),points=u?.points||0;
    const ready=available(s).reduce((n,r)=>n+r[1],0);
    return ['个人战功',`<div class="focus">${img('star')}<h2>${points} 贡献</h2><b>${s.medals} 战勋</b></div>`+
      row('击败 '+(u?.kills||0)+'　战败 '+(u?.deaths||0),'胜方另奖 100 战勋')+bar(points,500)+
      A.rewards.map(([goal,n])=>`<div class="row milestone"><span>${img('coin')}<b>${goal} 贡献</b></span><span>${n} 战勋</span><b class="${points>=goal?'mine':''}">${s.claimed.includes(goal)?'已领取':points>=goal?'可领取':'差 '+(goal-points)}</b></div>`).join('')+
      ok('claim',ready?'领取 '+ready+' 战勋':points>=500?'本夜已全部领取':'暂无可领奖励',!ready)+
      (s.battle?section('三队战绩')+s.battle.units.filter(v=>v.self).map(v=>row(v.name+' · 击败 '+v.kills+'　战败 '+v.deaths,v.points+' 贡献')).join(''):'')+
      section('贡献明细')+note(Object.entries(u?.stats||{}).map(([k,v])=>k+' +'+v).join('　')||'交战胜负均可得分。攻占、守住受袭镇和支援都有加分。')+
      (s.battle?btn('scoreboard','查看组织排名 ›','link fill'):'')];
  }
  /** 本城两阵营分别排名，首位只在获胜阵营中产生。 */
  function scoreboard(s){
    const b=s.battle;
    if(!b)return list(s);
    return ['阵营与组织',row(b.city.name,'甲贺 '+b.score[0]+'　伊贺 '+b.score[1])+
      pair(btn('merit','个人战功','gold'),btn('log','城战战报','jade'))+
      note('每控制一座镇每秒得 1 分。只有胜方贡献第一的组织获得驻城权。')+
      [s.side,1-s.side].map(side=>section(A.factions[side]+' · 组织总贡献')+
        B.group(b,side).map((g,i)=>`<div class="row rank ${g.key===s.key?'mine':''}"><b>${i+1}　${A.guild(g.key)}${g.key===s.key?' · 我':''}</b><span>${g.points}</span></div>`).join('')).join('')];
  }
  /** 单城和六城共用的结算账本，查看战报或继续下一晚都不重复入账。 */
  function results(s){
    const b=s.battle,r=s.outcome.own,u=B.profile(b),mine=r.holder===s.key;
    const name=r.holder===null?'暂无':A.guild(r.holder);
    return ['夜战结算',
      `<div class="finish f${r.winner}"><h2>${A.factions[r.winner]}胜 · ${b.city.name}</h2><strong>${r.score[0]} ∶ ${r.score[1]}</strong><span>甲贺　阵营积分　伊贺</span></div>`+
      row('驻城组织',name+(mine?' · 我':''))+row('城主',r.holder===null?'暂无':A.chief(r.holder,s.key)+' · '+b.city.name+'城主')+
      row('个人贡献',u.points+'　胜方战勋 +'+s.bonus)+row('本组织军需','本夜 +'+s.gain+' · 累计 '+s.stock)+
      (b.city.base?note('本里驻城收益归胜者，次日出战资格仍属原阵营。'):'')+
      pair(btn('scoreboard','组织排名','jade'),btn('merit','个人奖励'+(available(s).length?' ●':''),'gold'))+
      section('六城战果 · 甲贺对伊贺')+
      s.outcome.settled.map(x=>`<div class="row resultRow">${badge(x.winner)}<b>${A.names[x.id]}</b><span>${x.score[0]} ∶ ${x.score[1]}</span><span>${x.holder===null?'待定':A.guild(x.holder)}</span></div>`).join('')+
      note('下一晚按战果重选战线，未领取战勋自动补发。')+ok('next','进入第 '+(s.day+1)+' 夜')+
      btn('log','回看本城战报 ›','link fill')];
  }

  /** 创建指定弹窗的标题、正文。s 为当前演练，key 仅允许已注册界面。 */
  function get(key,s){
    const b=s.battle,u=hero(s);
    switch(key){
      case 'intel':case 'register':return cityInfo(s,key==='register');
      case 'list':return list(s);
      case 'supply':return supply(s);
      case 'dispatch':case 'townInfo':return town(s,key==='dispatch');
      case 'merit':return merit(s);
      case 'scoreboard':return scoreboard(s);
      case 'results':return results(s);
      case 'lock':return ['锁定报名',section(A.guild(s.key)+' · '+A.names[s.signed])+note('锁定至 19:55，演练补齐双方名额。空队即刻入营，在外的队伍完成任务后入营。今晚不能再换城。')+pair(btn('cancel','撤销报名','jade'),btn('confirmLock','锁定入营','gold'))];
      case 'rally':return ['集结军令',row('目标',b.city.towns[s.chosen])+note('在线成员自己决定是否响应。本次模拟有两位队友响应，回营后按最新军令出发。你的队伍仍需手动派遣。')+ok('order',s.chosen===b.order?'撤销当前军令':'发布集结军令')];
      case 'log':return ['战报',b?.log.length?`<ul class="logs">${b.log.map(e=>`<li><time>${clock(e.sec)}</time>${e.text}</li>`).join('')}</ul>`:note('暂无交战记录。进入备战后，军令和战况会记在这里。')+ok('list','查看今晚战线')];
      case 'time':return ['战场时间',row('剩余时间',clock(B.END-b.sec))+note('查看弹窗时战场自动暂停。倍速只改变演练时间。')+
        `<div class="speed">${[1,3,10,30].map(n=>btn('speed:'+n,n+'×',s.speed===n?'gold':'jade')).join('')}</div>`+
        (u.to>=0||u.at>=0?note('快进一战会推演至你的下一次交战结束，最多推进 60 秒。')+ok('step','快进一战'):'')+
        btn('pause',s.pause?'继续战斗':'保持暂停','jade fill')+btn('skip','推演至结算 ›','link fill')];
      case 'skip':return ['推演剩余战局',note('所有城池按相同规则继续交战。你的队伍将完成当前行动，回营后不会自动出征。仍能获得结算前已产生的贡献。')+ok('finish','确认推演至 20:30')];
      case 'duel':{
        if(!u.duel)return scoreboard(s);
        const d=u.duel,foe=b.units[d.team[1-u.side]];
        return ['交战详情',section(b.towns[u.at].name+' · '+(15-b.sec+d.start)+' 秒后结算')+Formation.summary(s,s.slot)+
          row('对手',A.guild(foe.key)+' · '+foe.name)+row('兵力',u.force+' 对 '+foe.force)+note('交手期间不可撤回。每战消耗 200 忍众，战败或三连胜回营。')+pair(btn('close','回到战场','jade'),btn('step','快进一战','gold'))];
      }
      case 'settings':return ['演练设置',row('当前身份',A.factions[s.side]+' · '+A.guild(s.key)+'首领')+
        row('组织军需',num(s.stock))+row('持有城池',A.names.filter((_,i)=>s.holders[i]===s.key).join('、')||'暂无')+
        section('以新身份重新演练')+note('以下操作将清空本轮进度。阵营仅可在新演练中更换。')+
        pair(btn('reset:0','甲贺开局','jade'),btn('reset:1','伊贺开局','jade'))+
        btn('siege','试试本里被围 · '+A.factions[s.side],'link fill')+
        ok('guide','阅读玩法规则')];
      case 'help':{
        const [title,desc]=coaching(s);
        return [title,note(desc)+row('今晚阶段',Screen.phaseName(s))+row('所属组织',A.guild(s.key))+
          (s.phase==='end'?ok('results','查看战果'):s.signed>=0&&s.phase==='signup'?ok('signed','定位已报名的城'):ok('close','继续'))+btn('settings','演练设置 ›','link fill')];
      }
    }
  }
  return {get};
})();
