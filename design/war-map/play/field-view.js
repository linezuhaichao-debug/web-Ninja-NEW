/** 共用军略舆图的外勤图层。保持城界不动，缩放时只增加任务标签和路线信息。 */
const FieldView=(()=>{
  const A=Atlas,E=Expedition,B=Battle,V=Screen,{$,put,pos,btn,img,clock}=V;
  const short={scout:'清剿',boss:'合剿',cart:'护送',raid:'截镖',west:'浅滩',east:'河口'};
  const glyph={scout:'忍',boss:'首',cart:'运',raid:'截',west:'舟',east:'船'};
  const stage={out:'行军',back:'返营',fight:'交战',wait:'等候',ship:'搬运'};
  const pct=v=>Math.min(100,Math.floor(v.total/v.goal*100));
  /** 一支队同时只显示一项行动。野外、城内、待命使用同一组编队按钮。 */
  function status(s,i){
    const q=s.squads[i],j=q.job,u=s.battle&&B.me(s.battle,i);
    if(j){
      if(j.stage==='ship')return s.field.boats[j.id].crew[0].duel?'船上交战':'搬运 '+pct(s.field.boats[j.id])+'%';
      return (j.stage==='back'?'返营':short[j.id])+' '+Math.max(0,j.until-s.field.sec)+'秒';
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
    const f=s.field,p=E.plot(s,id),left=f.clear-f.sec;
    if(id==='scout')return left>0?'粮道安全还剩 '+left+' 秒 · 军粮 +40':'清路 5 分钟 · 过关免伏击 · 军粮 +40';
    if(id==='boss')return '会合 20 秒 · 建议 1,400 人 · 锻材 +12';
    if(id==='cart')return (p.shortened?'前哨交付 · ':'')+(f.risk?(left>30?'已清路':'有伏兵')+' · 军粮 80～180':'内线无劫掠 · 军粮 +100');
    if(id==='raid'){
      const window=90-f.sec%150-p.travel;
      return window>=0&&f.lastRaid!==Math.floor(f.sec/150)?'还可拦截 '+window+' 秒 · 胜得 60 军粮':'下一车 '+(150-f.sec%150)+' 秒后出发';
    }
    const v=f.boats[id];
    if(v.done)return '本船已结算 · '+(420-f.sec%420)+' 秒后换船';
    return '搬运 '+pct(v)+'% · 我方 '+v.crew.filter(p=>p.here&&!p.side).length+' 对 '+v.crew.filter(p=>p.here&&p.side).length+' · 前五得锻材';
  }
  /** 任务牌固定在出发驿站或目标点。移动的镖车与返程队伍使用独立标记。 */
  function pins(s){
    const f=s.field;
    const cities=A.city.map(c=>`<button class="outpost f${s.owners[c.id]}" data-a="city:${c.id}" style="${pos(A.coords[c.id])}" aria-label="${c.name} · ${A.factions[s.owners[c.id]]}">${V.badge(s.owners[c.id])}<span>${c.name.replace('之里','').replace('城','')}</span></button>`);
    const events=E.ids.map(id=>{
      const i=E.assigned(s,id),v=f.boats[id],tip=v?(v.done?'已结':pct(v)+'%'):short[id];
      return `<button class="site task-${id} ${f.focus===id?'pinned':''}" style="${pos(E.plot(s,id).point)}" data-a="target:${id}" aria-label="${E.label(id)}">
       <b>${glyph[id]}</b><small>${f.zoom?E.label(id):tip}</small>${i<0?'':'<i>'+ (i+1)+'</i>'}</button>`;
    });
    return cities.join('')+events.join('');
  }
  /** 地图路径按实际经过的驿站绘制。载货时走实线，回营时倒序移动。 */
  function traffic(s){
    const f=s.field,paths=[],marks=[];
    function trace(points,kind){paths.push(`<polyline class="trail ${kind}" points="${points.map(a=>a.join(',')).join(' ')}"/>`)}
    function token(xy,text,cl){marks.push(`<i class="runner ${cl}" style="${pos(xy)}">${text}</i>`)}
    if(E.assigned(s,f.focus)<0)trace(E.plot(s,f.focus).path,'previewLine');
    if(f.focus==='raid'||E.assigned(s,'raid')>=0){
      const intercept=E.plot(s,'raid'),enemy=[E.xy(s,11),E.xy(s,10),intercept.path.at(-1)];
      trace(enemy,'hostile');
      trace([intercept.point,enemy.at(-1)],'previewLine');
      if(f.sec%150<105)token(E.along(enemy,f.sec%150/90),'敌','hostile');
    }
    for(const q of E.jobs(s)){
      const j=q.job,back=j.stage==='back',pct=(f.sec-j.start)/Math.max(1,j.until-j.start);
      trace(j.path,back?'returning':'');
      if(!back&&j.stage!=='out')continue;
      token(E.along(j.path,back?(1-pct)*j.ratio:pct),j.id==='cart'?'镖':j.slot+1,'team'+j.slot);
    }
    put('paths',V.roads(s)+paths.join(''));put('march',marks.join(''));
  }
  /** 选中目标若已有编队到场，优先展示该队和召回操作。 */
  function orders(s){
    const f=s.field,id=f.focus,i=E.assigned(s,id),j=s.squads[i]?.job,p=E.plot(s,id);
    const label=E.label(id),err=E.reason(s,id);
    let lead=j?(i+1)+'队 · '+(j.id==='cart'?'护送':stage[j.stage]):p.travel+' 秒';
    let note=hint(s,id),left=btn('detail',E.ship(id)?'搬运榜':id==='cart'?'选择路线':'委托详情','jade');
    let right=btn('launch',(s.slot+1)+'队'+short[id].replace(/浅滩|河口/,'登船'),'gold');
    if(j){
      if(j.id==='cart')note='在途军粮 '+j.cargo+' · '+(j.until-f.sec)+' 秒后交付';
      else if(j.stage!=='ship')note=stage[j.stage]+'还剩 '+(j.until-f.sec)+' 秒 · '+A.names[p.from]+'出发';
      if(j.stage==='ship'&&f.boats[id].crew[0].duel)lead=(i+1)+'队 · 交战';
      right=E.canRecall(s,j)?btn('withdraw:'+i,'撤回'+(i+1)+'队','gold'):btn('jump','推进 30 秒','gold',s.phase==='end');
    }else if(err){
      if((s.force<1000||err.includes('1,100'))&&!s.squads[s.slot].job&&!E.busy(s,s.slot))right=btn('supply','招募补员','gold');
      else if(s.squads[s.slot].job||E.busy(s,s.slot))right=btn('chooseFree','选择空队','gold');
      else right=btn('jump','推进 30 秒','gold',s.phase==='end');
      if(!E.ship(id)&&id!=='raid'||err.includes('次数'))note=err;
    }
    put('orders',`<div class="row cityLine">${btn('detail','<strong>'+label+'</strong><small>'+lead+' ›</small>','label')}${btn('inventory','军粮 '+s.food+' ›','wallet')}</div>
    <div class="note">${note}</div><div class="actions">${left+right}</div>`);
  }
  function render(s){
    const f=s.field;
    $('field').className='parchment outside'+(f.zoom?' magnify':'');
    put('towns',pins(s));traffic(s);orders(s);
    put('tools',btn('zoom',f.zoom?'− 全图':'＋ 放大','mapTool left')+btn('jump','+30 秒','mapTool right',s.phase==='end'));
    put('nav',[['field','fox','野外'],[s.battle?'return':'world','swords',s.battle?'回城战':'城战'],['lineup','face0','编队'],['supply','ninja','招募所'],['inventory','star','物资'],['fieldLog','scroll','战报']].map(([act,k,n],i)=>btn(act,img(k)+'<span>'+n+'</span>',i?'':'now')).join(''));
    const log=f.log.slice(0,3).map(e=>`<li><time>${clock(e.sec)}</time>${e.text}</li>`).join('');
    put('coach',`<div class="row"><b>第 ${s.day} 日 · ${A.factions[s.side]}</b><span>出动 ${E.jobs(s).length+s.squads.filter((q,i)=>E.busy(s,i)).length} / 3 队</span></div>
      <h2>三队分兵</h2><p>点目标，再选编队。先清竹林，粮车过关能保住 40 军粮。第三队可趁潮水退去前登船。</p>
      <div class="opList">${E.ids.map(k=>btn('target:'+k,E.label(k)+'<small>'+ (E.assigned(s,k)>=0?(E.assigned(s,k)+1)+'队':E.plot(s,k).travel+' 秒')+'</small>',k===f.focus?'on':'')).join('')}</div>
      ${log?'<ul>'+log+'</ul>':'<p class="asideNote">蓝地归甲贺，红地归伊贺。点城旗查看攻守和报名名额。放大后可拖动舆图。</p>'}
      <div class="row">${btn('fieldPause',s.pause?'继续':'暂停')+btn('jump','推进 30 秒')+btn(s.battle?'return':'world',s.battle?'回城战':'去城战报名')}</div>`);
  }
  /** 聚焦时滚到目标附近。时钟刷新不能持续拉回视角，保留手动拖动位置。 */
  function center(s){
    const box=$('mapWindow'),[x,y]=E.plot(s,s.field.focus).point;
    box.scrollLeft=x/100*box.scrollWidth-box.clientWidth/2;box.scrollTop=y/100*box.scrollHeight-box.clientHeight/2;
  }
  return {squads,render,status,center,hint,pct,short};
})();
