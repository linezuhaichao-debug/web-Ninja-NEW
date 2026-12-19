/** 只绘制相机窗口内的外勤内容。城旗、地块、河道与行军使用同一套百分比坐标。 */
const Panorama=(()=>{
  const A=Atlas,D=Districts,E=Expedition,V=Screen,{$,put,pos,btn}=V;
  const sprites={scout:0,boss:1,cart:5};
  const filters={all:'全部',scout:'叛忍',cart:'运输',relic:'秘藏'};
  const armies=['全军','友军','敌军','隐藏'];
  const group=D.group;
  const region=s=>s.field.view.z===1?s.city:Camera.area(s.field.view);
  const pct=v=>Math.min(100,Math.floor(v.total/v.goal*100));
  /** 排除来不及赶到或已领完的点，按同城、占领进度和距离返回同类的推荐目标。 */
  function find(s,type,city=region(s)){
    const f=s.field,center=A.coords[city];
    const score=id=>{
      const site=D.sites[id],v=f.relics[id],a=D.kind(id)==='raid'?E.carriage(s,id):null;
      const late=a&&(a.pass<f.sec+E.plot(s,id).travel||f.lastRaid[id]===a.round);
      const unavailable=f.cooldown[id]>f.sec||v&&E.entry(s,id)||late;
      return (unavailable?1000:0)+(E.assigned(s,id)>=0?500:0)+(site.city===city?0:150)+
        D.distance(center,site.point)+(v?pct(v)/2:0);
    };
    return D.ids.filter(id=>D.kind(id)===type).reduce((a,b)=>score(a)<=score(b)?a:b);
  }
  /** 片区显示城池总数。近景用立体城楼，进入城池情报以弹窗处理，不改变世界图坐标。 */
  function landmarks(s){
    const f=s.field,v=f.view,detailed=v.z>=Camera.detail;
    if(v.z<1.85)return V.flags(s,true);
    const pins=[],clear=Camera.clearArea(v,$('mapWindow'));
    if(detailed)for(const {point,sprite} of D.scenery){
      if(Camera.visible(v,point))pins.push(`<i class="sprite tile${sprite} grove" style="${pos(point)}"></i>`);
    }
    for(const c of A.city){
      const point=A.coords[c.id],side=s.owners[c.id],act=s.plan.active.includes(c.id)?side===s.side?'守':'攻':'';
      if(!Camera.visible(v,point,22))continue;
      const count=D.regions[c.id].filter(id=>D.relic(id)&&!f.relics[id].done).length;
      const piece=detailed?`<i class="keepArt ${c.base?'capital':c.big?'major':'minor'}"></i>`:V.badge(side);
      const tag=detailed?V.badge(side):'',info=detailed?'':'<small>忍 18 · 藏 '+count+'</small>';
      pins.push(`<button class="outpost f${side}" data-a="${detailed?'city':'region'}:${c.id}" style="${pos(point)}" aria-label="${c.name} · ${A.factions[side]} · ${detailed?'城池情报':'查看城郊'}">
        ${piece}<span class="keepName">${tag}${c.name}${act?'<b>'+act+'</b>':''}</span>${info}</button>`);
    }
    if(detailed)for(const id of D.ids){
      const {kind:k,point,num}=D.sites[id],i=E.assigned(s,id),on=id===f.focus;
      if(!clear(point)&&!on&&i<0||!Camera.visible(v,point,6)||!on&&i<0&&f.filter!=='all'&&group(k)!==f.filter)continue;
      const event=f.relics[id],cool=f.cooldown[id]>f.sec;
      const raid=k==='raid',a=raid&&E.carriage(s,id);
      if(raid&&!on&&i<0)continue;
      const text=event?(event.done?'已结':D.label(id)+' '+pct(event)+'%'):cool?(f.cooldown[id]-f.sec)+'秒':
        raid?(a.age<90?'截击点':'待发'):k==='cart'?'运粮驿站':k==='boss'?'叛忍头目':'叛忍';
      const icon=event?RelicPanels.icon(k):raid?'<b>截</b>':`<i class="sprite tile${sprites[k]}"></i>`;
      const progress=event&&!event.done?V.bar(event.total,event.goal):'';
      const flag=i<0?'':`<em>${i+1}队</em>`;
      pins.push(`<button class="site task-${k} ${on?'pinned':''} ${cool||event?.done?'spent':''}" style="${pos(point)}" data-a="target:${id}" aria-label="${D.code(id)} ${text}">${icon}<small>${text}</small>${progress}${flag}</button>`);
    }
    return pins.join('');
  }
  /** 缩略图为当前战线的实时缩印，白框表示视野。 */
  function mini(s){
    const {x,y,z}=s.field.view;
    const dots=A.coords.map((p,i)=>`<i class="f${s.owners[i]}" style="${pos(p)}"></i>`).join('');
    return `<div class="locator"><button class="miniMap" aria-label="点选小地图跳转区域">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${V.domains(s.owners)}</svg>
      ${dots}<span style="${pos([x,y])};width:${100/z}%;height:${100/z}%"></span></button>${btn('zoom:0','全图','miniBack')}</div>`;
  }
  /** 浮动入口只查找目标。屏幕底部唯一的玩法主导航项为大世界。 */
  function tools(s){
    const {view:v,army,filter,focus}=s.field,full=v.z===1;
    const launch=(action,graphic,title)=>btn(action,graphic+'<span>'+title+'</span>','shortcut');
    const title=full?'军略舆图':A.names[region(s)]+' · '+Number(v.z.toFixed(1))+'×';
    const status=btn('catalog:city',title+' ▾','mapTitle');
    const zoom='<div class="zoomer">'+btn('zoom:1','＋','',v.z===Camera.max,'放大地图')+
      btn('zoom:-1','−','',full,'缩小地图')+'</div>';
    const current=focus?btn('detail',D.label(focus)+' · 查看 ›','toTarget'):'';
    const quick=launch(s.battle?'return':'fronts',V.img('swords'),s.battle?'回城战':'城战')+
      launch('relics',RelicPanels.icon('shrine'),'秘藏')+launch('catalog:cart','<i class="sprite tile2"></i>','运输')+
      launch('catalog:scout','<i class="sprite tile0"></i>','清剿');
    const small=btn('fronts','今夜六城','mapTool right');
    return (full?small:mini(s)+'<div class="shortcuts">'+quick+'</div>')+status+zoom+
      (full?'':btn('jump','+30 秒','advance')+btn('layers',filter==='all'&&!army?'图层':filters[filter]+'·'+armies[army],'layers')+current)+
      btn('fieldLog',V.img('scroll')+'战报','fieldLog');
  }
  /** 相机参数只对野外地形生效。地块、道路、目标和部队保持世界坐标一致。 */
  function render(s){
    const f=s.field,v=f.view,el=$('terrain'),detail=v.z>=Camera.detail;
    $('field').className='parchment outside'+(v.z>1?' magnify':' overview')+(detail?' closeup':'')+(v.z>=8?' large':'');
    el.style.setProperty('--size-map',100*v.z+'%');
    el.style.setProperty('--x-map',50-v.x*v.z+'%');el.style.setProperty('--y-map',50-v.y*v.z+'%');
    const m=March.render(s);
    put('paths',V.roads(s)+m.paths);
    put('towns',landmarks(s));put('march',m.marks);put('tools',tools(s));
  }
  return {render,filters,armies,group,region,pct,find};
})();
