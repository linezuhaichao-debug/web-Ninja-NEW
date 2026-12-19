/** 忍者秘藏只提供活动总览、定位和本次占领详情。出征统一经过野外派遣校验。 */
const RelicPanels=(()=>{
  const A=Atlas,D=Districts,E=Expedition,V=Screen,{btn,bar,img,clock}=V;
  const grades=['shrine','vault','cache'];
  const icon=k=>`<i class="treasure art-${k}" aria-hidden="true"></i>`;
  const price=k=>img('ore')+D.grades[k].materials+' 锻材　'+img('coin')+D.grades[k].food+' 军粮';
  const remain=s=>Math.max(0,E.limits.relic-s.field.runs.relic);
  const forces=v=>v.units.filter(p=>p.here).length;
  const pct=v=>Math.min(100,Math.floor(v.total*100/v.goal));
  /** 每档给出尚在场的真实数量，筛选后列出同一批地图实体。 */
  function activity(s){
    const f=s.field;
    const cards=grades.map(k=>{
      const grade=D.grades[k],matches=D.relics.filter(id=>D.kind(id)===k&&!f.relics[id].done);
      return btn('relicList:'+k,icon(k)+`<span><b>${grade.name}</b><small>剩余 ${matches.length} 处</small></span>`,'tier '+k);
    });
    return ['秘藏争夺',`<div class="huntBanner"><b>秘藏现世</b><span>下次补充　${clock(10-f.sec%10)}</span>${btn('relicRules','规则 ›')}</div>
      <div class="tiers">${cards.join('')}</div><div class="prizes"><b>占领贡献前五可得</b><div>${img('ore')}20～50 锻材　${img('coin')}40～100 军粮</div></div>
      <div class="row"><span>今日可领奖</span><b>${remain(s)} / ${E.limits.relic} 次</b></div>${btn('relicList:all','查看秘藏列表','gold fill')}`];
  }
  /** 优先展示本人的队伍，然后按可否赶到和行军时长排序。前往只移动镜头。 */
  function list(s){
    const f=s.field,k=f.grade||'all';
    const ids=D.relics.filter(id=>(k==='all'||D.kind(id)===k)&&!f.relics[id].done);
    const priority=id=>(E.assigned(s,id)>=0?-1:E.entry(s,id)?1:0)*1000+E.plot(s,id).travel+pct(f.relics[id])/100;
    ids.sort((a,b)=>priority(a)-priority(b));
    const items=ids.map(id=>{
      const v=f.relics[id],g=D.kind(id),j=E.assigned(s,id);
      const eta=j>=0?(j+1)+'队已派':E.entry(s,id)?'暂不可派':E.plot(s,id).travel+'秒抵达';
      return `<article class="huntRow ${g}"><div>${icon(g)}${bar(v.total,v.goal)}<b>${pct(v)}%</b></div>
        <div><b>${D.label(id)} ${D.sites[id].num} · ${A.names[D.sites[id].city]}</b><small>在场 ${forces(v)} 队 · ${eta}</small><small>${price(g)}</small></div>
        ${btn('locateSite:'+id,'前往','goTo')}</article>`;
    });
    return [(k==='all'?'秘藏列表':D.grades[k].name)+' · '+ids.length+' 处',
      '<div class="row">'+btn('relics','‹ 活动总览','link')+'<b>今日可领奖 '+remain(s)+' 次</b></div>'+
      (items.join('')||'<p>本批已结束，下一次补充后再来。</p>')];
  }
  /** 占领总进度按门槛计算，个人进度为该玩家贡献的份额，离场后保留。 */
  function detail(s){
    const f=s.field,id=f.focus,v=f.relics[id],k=D.kind(id),p=E.plot(s,id),idx=E.assigned(s,id);
    const rank=E.rank(v),n=rank.findIndex(p=>p.i===0)+1;
    const leaders=Array.from({length:5},(_,i)=>{
      const u=rank[i];
      const face=u?img(u.i?'hero'+(1+(u.i-1)%5):'face0'):'<b>＋</b>';
      return `<span class="leader ${u?.i===0?'self':''}">${face}<small>${u?u.name:'空位'}</small><b>${u?(u.pts*100/v.goal).toFixed(1)+'%':'—'}</b></span>`;
    }).join('');
    const err=E.entry(s,id),left=v.done?'已结算':clock(419+v.start-f.sec)+' 后消失';
    const mine=idx<0?'':(idx+1)+'队 · '+FieldView.status(s,idx);
    const cta=idx>=0?btn('launch','查看本队','gold'):err?btn('relicList:all','换一处','gold'):btn('launch','派队争夺','gold',!remain(s));
    return [D.label(id)+' '+D.sites[id].num,`<div class="targetHero ${k}">${icon(k)}<span><b>${A.names[D.sites[id].city]}郊外</b>
      <small>${D.grades[k].tone}色秘藏 · ${left}</small><small>在场 ${forces(v)} 队　我方 ${E.guards(v)}/${E.seats}</small></span></div>
      <div class="row">占领进度 <b>${v.total} / ${v.goal} · ${pct(v)}%</b></div>${bar(v.total,v.goal)}
      <div class="prizes"><b>贡献前五 · 每人奖励</b><div>${price(k)}</div></div>
      <div class="leaders">${leaders}</div><div class="row">我的排名 · ${n?'第 '+n+' 名':'未上榜'}<b>可领奖 ${remain(s)} 次</b></div>
      <p class="muted">${mine||err||A.names[p.from]+'出发，行军 '+p.travel+' 秒。交战时暂停占领。'}</p>
      <div class="relicActs">${btn('standing','排行','jade')+btn('guard','守军','jade')+cta}</div>`];
  }
  /** 守军显示仍在场的双方部队；排名包含中途战败、主动撤离的贡献者。 */
  function roster(s,guards){
    const v=s.field.relics[s.field.focus],all=guards?v.units.filter(u=>u.here):E.rank(v);
    const rows=all.map((u,i)=>{
      const verdict=u.duel?'交战':u.here?'占领中':'已离开';
      return `<div class="row rank ${u.i?'':'mine'}"><span>${guards?'':(i+1)+'　'}${V.badge(u.side?1-s.side:s.side)} ${u.name}</span><span>${verdict}</span><b>${u.pts} 秒</b></div>`;
    });
    return [guards?'驻守部队':'个人占领排行','<p>'+D.code(v.id)+'</p>'+
      (rows.join('')||'<p>'+(guards?'暂无守军，可先行占领。':'尚无人获得有效占领进度。')+'</p>')+btn('detail','返回秘藏','gold fill')];
  }
  function get(s,key){
    switch(key){
      case 'relics':return activity(s);
      case 'relicList':return list(s);
      case 'detail':if(D.relic(s.field.focus))return detail(s);break;
      case 'guard':case 'standing':return roster(s,key==='guard');
      case 'relicRules':return ['秘藏规则','<p>全图分三档，每 10 秒补充已结束的秘藏。每处最多存在 7 分钟。</p><p>每处每人限一队，每方最多五队。每队每秒占领 1 点，遭遇敌人时先交战。撤退与战败保留本轮贡献。</p><p>占满后两方合排，贡献前五获奖。每天最多三次，未占满或未上榜均不消耗次数。</p>'+btn('relics','返回活动','gold fill')];
    }
  }
  return {get,icon,pct};
})();
