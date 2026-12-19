/** 大世界状态。全图与近景共享坐标，编队同时读取城战和外勤占用。 */
const FieldView=(()=>{
  const A=Atlas,E=Expedition,B=Battle,V=Screen,{$,put,btn,img,clock}=V;
  const short={scout:'清剿',boss:'合剿',cart:'护送',raid:'截镖',cache:'夺宝',vault:'夺宝',shrine:'夺宝'};
  const D=Districts,P=Panorama;
  const pct=P.pct;
  /** 一支队同时只显示一项行动。野外、城内、待命使用同一组编队按钮。 */
  function status(s,i){
    const q=s.squads[i],j=q.job,u=s.battle&&B.me(s.battle,i);
    if(j){
      if(j.stage==='occupy')return s.field.relics[j.id].units[0].duel?'争夺中':'占领 '+pct(s.field.relics[j.id])+'%';
      return (j.stage==='back'?'返营':short[E.kind(j.id)])+' '+Math.max(0,j.until-s.field.sec)+'秒';
    }
    if(u?.at>=0)return (u.duel?'战':'守')+'·'+s.battle.city.towns[u.at];
    if(u?.to>=0)return '赴'+s.battle.city.towns[u.to];
    return q.force<1000?'待补员':Formation.heroes[q.heroes[0]]+' · 待命';
  }
  function squads(s){
    $('squads').hidden=s.location==='town'&&!s.battle;
    if(s.location==='field'){
      const teams=s.squads.map((q,i)=>{
        const k=q.heroes[0],face=k>=6?'<i class="subFace">'+Formation.heroes[k][0]+'</i>':img('hero'+k);
        const busy=q.job||E.busy(s,i),text=busy?status(s,i):q.force<1000?'待补员':'待命';
        return btn('squad:'+i,face+'<b>'+(i+1)+'</b><small>'+text+'</small>',(i===s.slot?'chosen ':'')+(busy?'working':''),false,(i+1)+'队 '+status(s,i)+' '+q.force+'忍众');
      });
      put('squads',teams.join('')+btn('chooseFree','调度','roster'));return;
    }
    put('squads',s.squads.map((q,i)=>btn('squad:'+i,
      `<b>${i+1}</b><span>${status(s,i)}<small>${q.force} 忍众</small></span>`,s.slot===i?'chosen':'',false,(i+1)+'队 '+status(s,i)+' '+q.force+'忍众')).join(''));
  }
  /** 集中计算还要走多久及交战风险，情报、地图底栏、出征确认复用这些读数。 */
  function hint(s,id){
    const f=s.field,p=E.plot(s,id),k=E.kind(id),risk=s.squads[E.assigned(s,id)]?.job?.risk??f.risk,left=(f.clear[D.sites[id].city]||0)-f.sec;
    if(k==='scout')return left>0?'粮道安全还剩 '+left+' 秒 · 军粮 +40':'本城清路 5 分钟 · 军粮 +40';
    if(k==='boss')return '会合 20 秒 · 建议 1,400 人 · 锻材 +12';
    if(k==='cart')return (p.shortened?'前哨交付 · ':'')+(risk?(left>30?'已清路':'有伏兵')+' · 军粮 80～180':'内线无劫掠 · 军粮 +100');
    if(k==='raid'){
      const a=E.carriage(s,id),window=a.pass-f.sec-p.travel;
      return window>=0&&f.lastRaid[id]!==a.round?'还可拦截 '+window+' 秒 · 胜得 60 军粮':'下一车 '+(150-a.age)+' 秒后出发';
    }
    const v=f.relics[id];
    if(v.done)return '本轮已结束 · '+(v.next-f.sec)+' 秒后刷新';
    return '占领 '+pct(v)+'% · 我方 '+v.units.filter(p=>p.here&&!p.side).length+' 对 '+v.units.filter(p=>p.here&&p.side).length+' · 前五得锻材';
  }
  /** 桌面辅助栏只提供同一地图的快捷定位，手机端由地图两侧的入口承担。 */
  function render(s){
    const f=s.field,city=P.region(s);
    P.render(s);
    const log=f.log.slice(0,3).map(e=>`<li><time>${clock(e.sec)}</time>${e.text}</li>`).join('');
    const options=['scout','boss','cart','raid'].map(k=>{
      const id=P.find(s,k,city);
      return btn('locateSite:'+id,E.label(id)+'<small>'+E.plot(s,id).travel+' 秒</small>',f.focus===id?'on':'');
    });
    put('coach',`<div class="row"><b>第 ${s.day} 日 · ${A.factions[s.side]}</b><span>${A.guild(s.key)} · 首领</span></div>
      <h2>${f.view.z===1?'军略舆图':A.names[city]+'一带'}</h2>
      <p>${f.view.z===1?'点城旗深入城郊，点城楼查看报名。':'点地图目标查看详情和出征。滚轮缩放，按住拖动。左上角可返回十二城全图。'}</p>
      <div class="opList">${options.join('')}${btn('relics','秘藏争夺 ›')+btn(s.battle?'return':'fronts',s.battle?'返回战场 ›':'今夜六城 ›')}</div>
      ${log?'<ul>'+log+'</ul>':'<p class="asideNote">行军名牌显示模拟玩家。点名牌查看去向，点左下编队定位自己的部队。</p>'}
      <div class="row">${btn('fieldPause',s.pause?'继续':'暂停')+btn('jump','推进 30 秒')+btn('fieldLog','野外战报')}</div>`);
  }
  return {squads,render,status,hint,pct,short};
})();
