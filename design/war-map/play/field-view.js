/** 共用军略舆图的外勤图层。保持城界不动，缩放时只增加任务标签和路线信息。 */
const FieldView=(()=>{
  const A=Atlas,E=Expedition,B=Battle,V=Screen,{$,put,pos,btn,img,clock}=V;
  const short={scout:'清剿',boss:'合剿',cart:'护送',raid:'截镖',west:'浅滩',east:'河口'};
  const D=Districts,P=Panorama;
  const stage={out:'行军',back:'返营',fight:'交战',wait:'等候',ship:'搬运'};
  const pct=P.pct;
  /** 一支队同时只显示一项行动。野外、城内、待命使用同一组编队按钮。 */
  function status(s,i){
    const q=s.squads[i],j=q.job,u=s.battle&&B.me(s.battle,i);
    if(j){
      if(j.stage==='ship')return s.field.boats[j.id].crew[0].duel?'船上交战':'搬运 '+pct(s.field.boats[j.id])+'%';
      return (j.stage==='back'?'返营':short[E.kind(j.id)])+' '+Math.max(0,j.until-s.field.sec)+'秒';
    }
    if(u?.at>=0)return (u.duel?'战':'守')+'·'+s.battle.city.towns[u.at];
    if(u?.to>=0)return '赴'+s.battle.city.towns[u.to];
    return q.force<1000?'待补员':Formation.heroes[q.heroes[0]]+' · 待命';
  }
  function squads(s){
    $('squads').hidden=s.location==='world'||s.location==='town'&&!s.battle;
    put('squads',s.squads.map((q,i)=>btn('squad:'+i,
      `<b>${i+1}</b><span>${status(s,i)}<small>${q.force} 忍众</small></span>`,s.slot===i?'chosen':'',false,(i+1)+'队 '+status(s,i)+' '+q.force+'忍众')).join(''));
  }
  /** 集中计算还要走多久及交战风险，情报、地图底栏、出征确认复用这些读数。 */
  function hint(s,id){
    const f=s.field,p=E.plot(s,id),k=E.kind(id),left=(f.clear[D.sites[id].city]||0)-f.sec;
    if(k==='scout')return left>0?'粮道安全还剩 '+left+' 秒 · 军粮 +40':'本城清路 5 分钟 · 军粮 +40';
    if(k==='boss')return '会合 20 秒 · 建议 1,400 人 · 锻材 +12';
    if(k==='cart')return (p.shortened?'前哨交付 · ':'')+(f.risk?(left>30?'已清路':'有伏兵')+' · 军粮 80～180':'内线无劫掠 · 军粮 +100');
    if(k==='raid'){
      const a=E.carriage(s,id),window=a.pass-f.sec-p.travel;
      return window>=0&&f.lastRaid[id]!==a.round?'还可拦截 '+window+' 秒 · 胜得 60 军粮':'下一车 '+(150-a.age)+' 秒后出发';
    }
    const v=f.boats[id];
    if(v.done)return '本船已结算 · '+(v.next-f.sec)+' 秒后换船';
    return '搬运 '+pct(v)+'% · 我方 '+v.crew.filter(p=>p.here&&!p.side).length+' 对 '+v.crew.filter(p=>p.here&&p.side).length+' · 前五得锻材';
  }
  /** 没有选定委托时，指明当前城郊，提供就近查找、图层选择与入城入口。 */
  function browse(s){
    const v=s.field.view,id=P.region(s),full=v.z===1,local=v.z>=Camera.detail;
    const title=full?'十二城沙盘':A.names[id]+'郊外';
    const subtitle=full?'今夜六城攻守':local?'15 叛忍 · 3 头目':'放大查看委托';
    const tip=full?'点城旗看城郊 · 滚轮或双指缩放':local?'拖动探索 · 点目标派队 · 点行军名牌查去向':'点城旗展开附近的叛忍、粮车和货船';
    const cta=local?btn('directory','找附近目标','gold'):btn('region:'+id,'探索'+A.names[id]+(A.city[id].base?'周边':'郊'),'gold');
    put('orders',`<div class="row cityLine">${btn('directory','<strong>'+title+'</strong><small>'+subtitle+' ›</small>','label')}${btn('inventory','军粮 '+s.food+' ›','wallet')}</div>
      <div class="note">${tip}</div><div class="actions">${local?btn('city:'+id,'查看城战','jade'):btn('directory','查找目标','jade')}${cta}</div>`);
  }
  /** 选中目标若已有编队到场，优先展示该队和召回操作。 */
  function orders(s){
    const f=s.field,id=f.focus,i=E.assigned(s,id),j=s.squads[i]?.job,p=E.plot(s,id);
    const label=E.label(id)+' '+D.sites[id].num,err=E.reason(s,id),k=E.kind(id);
    let lead=j?(i+1)+'队 · '+(k==='cart'?'护送':stage[j.stage]):p.travel+' 秒';
    let note=hint(s,id),left=btn('detail',E.ship(id)?'搬运榜':k==='cart'?'选择路线':'委托详情','jade');
    let right=btn('launch',(s.slot+1)+'队'+short[k].replace(/浅滩|河口/,'登船'),'gold');
    if(j){
      if(k==='cart')note='在途军粮 '+j.cargo+' · '+(j.until-f.sec)+' 秒后交付';
      else if(j.stage!=='ship')note=stage[j.stage]+'还剩 '+(j.until-f.sec)+' 秒 · '+A.names[p.from]+'出发';
      if(j.stage==='ship'&&f.boats[id].crew[0].duel)lead=(i+1)+'队 · 交战';
      right=E.canRecall(s,j)?btn('withdraw:'+i,'撤回'+(i+1)+'队','gold'):btn('jump','推进 30 秒','gold',s.phase==='end');
    }else if(err){
      if((s.force<1000||err.includes('1,100'))&&!s.squads[s.slot].job&&!E.busy(s,s.slot))right=btn('supply','招募补员','gold');
      else if(s.squads[s.slot].job||E.busy(s,s.slot))right=btn('chooseFree','选择空队','gold');
      else right=btn(E.ship(id)?'catalog:ship':'directory',E.ship(id)?'换一艘船':'换个目标','gold');
      if(!E.ship(id)&&k!=='raid'||err.includes('次数')||err.includes('已满'))note=err;
    }
    put('orders',`<div class="row cityLine">${btn('detail','<strong>'+label+'</strong><small>'+lead+' ›</small>','label')}${btn('inventory','军粮 '+s.food+' ›','wallet')}</div>
    <div class="note">${note}</div><div class="actions">${left+right}</div>`);
  }
  function render(s){
    const f=s.field;
    P.render(s);
    if(f.focus)orders(s);else browse(s);
    put('nav',[['field','fox','野外'],[s.battle?'return':'world','swords',s.battle?'回城战':'城战'],['lineup','face0','编队'],['supply','ninja','招募所'],['inventory','star','物资'],['fieldLog','scroll','战报']].map(([act,k,n],i)=>btn(act,img(k)+'<span>'+n+'</span>',i?'':'now')).join(''));
    const log=f.log.slice(0,3).map(e=>`<li><time>${clock(e.sec)}</time>${e.text}</li>`).join('');
    const city=P.region(s);
    const options=D.types.map(k=>{
      const id=P.find(s,k,city);
      return btn('locateSite:'+id,E.label(id)+'<small>'+E.plot(s,id).travel+' 秒</small>',f.focus===id?'on':'');
    });
    put('coach',`<div class="row"><b>第 ${s.day} 日 · ${A.factions[s.side]}</b><span>出动 ${E.jobs(s).length+s.squads.filter((q,i)=>E.busy(s,i)).length} / 3 队</span></div>
      <h2>${f.view.z===1?'军略舆图':A.names[city]+'一带'}</h2>
      <p>${f.view.z===1?'滚轮放大，按住拖动。点一座城，查看周边的叛忍、车队、货船和行军路线。':'点目标选择编队。蓝色甲旗、红色伊旗代表模拟玩家，点行军名牌查看目的地。可用小地图跳转。'}</p>
      <div class="opList">${options.join('')}</div>
      ${log?'<ul>'+log+'</ul>':'<p class="asideNote">每城 15 处个人叛忍、3 处组织营寨、2 座驿站、3 路敌车、6 艘公共货船。点野外情报查找全图目标。</p>'}
      <div class="row">${btn('fieldPause',s.pause?'继续':'暂停')+btn('jump','推进 30 秒')+btn(s.battle?'return':'world',s.battle?'回城战':'去城战报名')}</div>`);
  }
  return {squads,render,status,hint,pct,short};
})();
