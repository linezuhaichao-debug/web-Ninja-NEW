/** 野外情报只读取当前军情。预览和确认共用出发点、路线、库存、秘藏进度。 */
const FieldPanels=(()=>{
  const A=Atlas,E=Expedition,F=FieldView,{btn,clock}=Screen;
  const D=Districts,P=Panorama;
  const row=(a,b)=>`<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const text=m=>'<p class="muted">'+m+'</p>';
  const action=(a,t,disabled=false)=>btn(a,t,'gold fill',disabled);
  /** 选队按钮在招募、出征和外勤调度中显示三支部队的实时状态。 */
  function picker(s,cmd){
    return '<div class="pick">'+s.squads.map((q,i)=>btn(cmd+':'+i,(i+1)+'队 · '+q.force+'<small>'+F.status(s,i)+'</small>',i===s.slot?'chosen':'')).join('')+'</div>';
  }
  function objective(s,confirm){
    const f=s.field,id=f.focus,k=E.kind(id),p=E.plot(s,id),found=E.assigned(s,id),q=s.squads[found];
    const info=E.relic(id)?RelicPanels.icon(k):'<i class="sprite tile'+({scout:0,boss:1,raid:2,cart:5})[k]+'"></i>';
    let html='<div class="targetHero">'+info+'<span><b>'+A.names[D.sites[id].city]+' · '+D.label(id)+' '+D.sites[id].num+'</b><small>'+A.names[p.from]+'出发 · 行军 '+(q?.job.travel??p.travel)+' 秒</small></span></div>'+text(F.hint(s,id));
    if(k==='scout')html+=text('个人目标，不必抢最后一击。到达后交手 15 秒，扣 100 忍众。胜利后 300 秒内，发往本城的前线粮车通过竹林免伏击。每处独立刷新，间隔 45 秒。');
    if(k==='boss')html+=text('召集组织成员，抵达后等候 20 秒。演练中一名队友响应，出战至少 1,400 人可胜。交手 15 秒，扣 100 忍众。');
    if(k==='cart'){
      const risk=q?q.job.risk:f.risk;
      if(!q)html+='<div class="actions">'+btn('road:0','内线 · 90秒',f.risk?'jade':'gold')+btn('road:1','前线 · 120秒',f.risk?'gold':'jade')+'</div>';
      html+=row('目的地',p.shortened?'己方边界哨站':A.names[p.to])+
        text(risk?'出发第 30 秒过竹林，未清剿则损失 40 军粮和 100 忍众。第 90 秒与劫镖队交手，扣 200 忍众，败则再损失 60 军粮。':'内线直接交付 100 军粮，不遇敌。')+
        text('发车后无法撤回，交付即释放编队。每日两单，内外线共用次数。');
    }
    if(k==='raid')html+=row('本车过点',E.carriage(s,id).age>90?'已通过':clock(90-E.carriage(s,id).age))+text('敌车每 150 秒一班，第 90 秒过拦截点。提前赶到才能截击。只打一场，双方各扣 200 忍众。每辆车只能尝试一次。');
    if(E.relic(id))html+=text('每次交战消耗 200 忍众。占满后，个人贡献前五可得锻材和军粮。');
    if(!q)html+=picker(s,'chooseOrder')+row('今日已用次数',f.runs[E.key(id)]+' / '+E.limits[E.key(id)])+
      action('execute',E.reason(s,id)||'派遣 '+(s.slot+1)+' 队 · '+E.label(id),!!E.reason(s,id));
    else html+=row('当前编队',(found+1)+'队 · '+F.status(s,found))+
      (E.canRecall(s,q.job)?action('withdraw:'+found,'撤回此队'):action('close','返回沙盘'));
    return [E.label(id)+(confirm?' · 出征':''),html];
  }
  /** 从玩法入口搜寻本城实体。点行可返回共享地图定位并查看目标。 */
  function directory(s){
    const f=s.field,cid=P.region(s),type=f.catalog||'near',ids=D.regions[cid];
    const options=[['scout','清剿叛忍'],['cart','护送与截镖'],['relic','秘藏争夺'],['city','前往其他城']];
    if(type==='city')return ['选择城郊',A.city.map(c=>btn('region:'+c.id,Screen.badge(s.owners[c.id])+c.name+'<span>18 处敌情 · 6 处秘藏</span>›','listBtn')).join('')];
    if(type==='near')return ['世界搜寻',options.map(([k,title])=>btn(k==='relic'?'relics':'catalog:'+k,title+'<span>前往 ›</span>','listBtn')).join('')+
      btn('layers','设置显示目标与行军路线','jade fill')];
    const item=id=>{
      const {city,num}=D.sites[id],p=E.plot(s,id),i=E.assigned(s,id);
      let time=f.cooldown[id]>f.sec?'刷新中':p.travel+' 秒';
      if(D.kind(id)==='raid'){
        const a=E.carriage(s,id);
        time=a.pass<f.sec+p.travel||f.lastRaid[id]===a.round?'等下一车':'可截 '+(a.pass-f.sec-p.travel)+' 秒';
      }
      return btn('locateSite:'+id,'<b>'+E.label(id)+' '+num+'</b><span>'+A.names[city]+' · '+(i<0?time:(i+1)+'队进行中')+'</span>›','listBtn');
    };
    const filtered=ids.filter(id=>P.group(D.kind(id))===type);
    return [A.names[cid]+' · '+(type==='scout'?'清剿':'运输'),
      '<div class="row">'+btn('catalog:city','更换城郊 ›','link')+'<b>点选定位到地图</b></div>'+filtered.map(item).join('')];
  }
  function get(s,cmd){
    const f=s.field,special=RelicPanels.get(s,cmd);
    if(special)return special;
    switch(cmd){
      case 'lineup':return Formation.panel(s);
      case 'launch':case 'detail':return objective(s,cmd==='launch');
      case 'directory':return directory(s);
      case 'layers':return ['地图图层',text('城郊目标')+'<div class="tabs">'+Object.entries(P.filters).map(([k,t])=>btn('filter:'+k,t,k===f.filter?'on':'')).join('')+'</div>'+
        text('模拟玩家行军')+'<div class="tabs">'+P.armies.map((t,i)=>btn('army:'+i,t,i===f.army?'on':'')).join('')+'</div>'+
        text('甲贺蓝旗，伊贺红旗。自己的队伍和路线始终显示。')+action('close','返回地图')];
      case 'march':{
        const m=March.party(s,f.inspect);
        return [A.factions[m.side]+' · '+m.name,row('模拟玩家',m.side===s.side?'友军':'敌军')+row('目标',D.code(m.target))+
          row('预计抵达',m.eta+' 秒')+text('这是离线行军演示。其他队伍不会抢走你的个人目标。')+action('locateSite:'+m.target,'前往目的地')];
      }
      case 'fieldTime':return ['沙盘时间',row('野外演练已过',clock(f.sec))+text('开图后自动走表，弹窗内暂停。切到城战后，两处同时推进。')+
        '<div class="speed">'+[1,3,10,30].map(n=>btn('speed:'+n,n+'×',s.speed===n?'gold':'jade')).join('')+'</div>'+
        action('fieldPause',s.pause?'继续':'暂停')+btn('jump','推进 30 秒','jade fill')];
      case 'inventory':return ['物资与军情',row('个人军粮',s.food)+row('锻造材料',s.materials)+row('忍众储备',s.reserve)+row('组织军需',s.stock)+
        text('野外产出的军粮可在招募所换取忍众。锻材供养成使用。野外不结算城战贡献。')+
        Object.entries({scout:'清剿',boss:'合剿',cart:'发车',raid:'截镖得手',relic:'秘藏领奖'}).map(([k,v])=>row(v,f.runs[k]+' / '+E.limits[k])).join('')+
        action('section:supply','前往忍众招募所')+btn('fieldLog','野外战报','link fill')];
      case 'fieldLog':return ['野外战报',f.log.length?'<ul class="logs">'+f.log.map(v=>`<li><time>${clock(v.sec)}</time>${v.text}</li>`).join('')+'</ul>':text('暂无记录。选择叛忍、车队或秘藏后派出一队。')];
      case 'chooseFree':return ['调度编队',picker(s,'squad')+text('三队同时在外时，可以快进或撤回可召回的队伍。点下方的队伍可定位正在执行的任务。')+
        s.squads.map((q,i)=>q.job?btn('locate:'+i,(i+1)+'队 · '+E.label(q.job.id)+' ›','link fill'):'').join('')+action('jump','推进 30 秒')];
    }
  }
  return {get,picker};
})();
