/** 只绘制相机窗口内的外勤内容。城旗、地块、河道与行军使用同一套百分比坐标。 */
const Panorama=(()=>{
  const A=Atlas,D=Districts,E=Expedition,V=Screen,{$,put,pos,btn}=V;
  const sprites={scout:0,boss:1,cart:5,west:3,east:4};
  const filters={all:'全部',scout:'叛忍',cart:'运输',ship:'货船'};
  const armies=['全军','友军','敌军','隐藏'];
  const group=D.group;
  const region=s=>s.field.focus?D.sites[s.field.focus].city:s.field.view.z===1?s.city:Camera.area(s.field.view);
  const pct=v=>Math.min(100,Math.floor(v.total/v.goal*100));
  /** 排除来不及赶到或已领完的点，按同城、剩余量和距离返回同类的推荐目标。 */
  function find(s,type,city=region(s)){
    const f=s.field,center=A.coords[city];
    const score=id=>{
      const site=D.sites[id],v=f.boats[id],a=D.kind(id)==='raid'?E.carriage(s,id):null;
      const late=a&&(a.pass<f.sec+E.plot(s,id).travel||f.lastRaid[id]===a.round);
      const unavailable=f.cooldown[id]>f.sec||v&&E.berth(s,id)||late;
      return (unavailable?1000:0)+(E.assigned(s,id)>=0?500:0)+(site.city===city?0:150)+
        D.distance(center,site.point)+(v?pct(v)/2:0);
    };
    return D.ids.filter(id=>D.kind(id)===type).reduce((a,b)=>score(a)<=score(b)?a:b);
  }
  /** 河线经过各个靠泊点，用三次曲线衔接，保证缩放后船仍在水面上。 */
  const basins=[[0],[1,2,3],[4,5],[6,7],[8,9,10],[11]];
  const streams=basins.map(row=>{
    const points=row.flatMap(i=>D.rivers[i].slice(1,-1)).sort((a,b)=>a[0]-b[0]);
    const [x,y]=points[0],[u,v]=points.at(-1);
    // 支流连续穿过相邻城池，外缘接入山溪或海面，不额外生成重复的可点击泊位。
    points.unshift([x-10,y-4],[x-4,y-1]);
    points.push([u+5,v+1],[u+14,v-.6]);
    const path=points.slice(1).reduce((d,[x,y],i)=>{
      const [u,v]=points[i];
      return d+' C'+(u*.56+x*.44)+' '+v+' '+(u*.44+x*.56)+' '+y+' '+x+' '+y;
    },'M'+points[0].join(' '));
    return `<path class="bank" d="${path}"/><path class="water" d="${path}"/><path class="foam" d="${path}"/>`;
  }).join('');
  /** 细近景补充山径。只展示本地林地之间的土路，不改变报名使用的常规路网。 */
  const tracks=D.regions.map((ids,i)=>{
    const line=indices=>[A.coords[i],...indices.map(n=>D.sites[ids[n]].point)].map(p=>p.join(',')).join(' ');
    return [[9,2,1,0,7,13],[10,4,5,12,19],[8,14,15,22],[17,18,24]].map(ns=>
      '<polyline class="track" points="'+line(ns)+'"/>').join('');
  }).join('');
  /** 片区级缩放只显示城旗与聚合数量，进入细节层才为每个可交互目标生成按钮。 */
  function landmarks(s){
    const f=s.field,v=f.view,detailed=v.z>=Camera.detail;
    if(v.z<1.85)return V.flags(s,true);
    const pins=[];
    if(detailed)for(const {point,sprite} of D.scenery){
      if(Camera.visible(v,point))pins.push(`<i class="sprite tile${sprite} grove" style="${pos(point)}"></i>`);
    }
    for(const c of A.city){
      const point=A.coords[c.id],side=s.owners[c.id],act=s.plan.active.includes(c.id)?side===s.side?'守':'攻':'';
      if(!Camera.visible(v,point,22))continue;
      const count=D.regions[c.id].filter(id=>D.ship(id)&&!f.boats[id].done).length;
      const more=detailed?'':'<small>忍 18 · 船 '+count+'</small>';
      pins.push(`<button class="outpost f${side}" data-a="${detailed?'city':'region'}:${c.id}" style="${pos(point)}" aria-label="${c.name} · ${A.factions[side]} · ${detailed?'前往城战':'查看城郊'}">${V.badge(side)}<span>${c.name}${act?' · '+act:''}</span>${more}</button>`);
    }
    if(detailed)for(const id of D.ids){
      const {kind:k,point,num}=D.sites[id],i=E.assigned(s,id),on=id===f.focus;
      if(!Camera.visible(v,point)||!on&&i<0&&f.filter!=='all'&&group(k)!==f.filter)continue;
      const boat=f.boats[id],cool=f.cooldown[id]>f.sec;
      const raid=k==='raid',a=raid&&E.carriage(s,id);
      if(raid&&a.age<105&&!on&&i<0)continue;
      const text=boat?(boat.done?'已结':pct(boat)+'%'):cool?(f.cooldown[id]-f.sec)+'秒':
        raid?(a.age<90?'截击点':'待发'):k==='cart'?'运粮':k==='boss'?'头目':on?'叛忍 '+num:'';
      const icon=raid?'<b>截</b>':`<i class="sprite tile${sprites[k]}"></i>`;
      pins.push(`<button class="site task-${k} ${on?'pinned':''} ${cool||boat?.done?'spent':''}" style="${pos(point)}" data-a="target:${id}" aria-label="${D.code(id)} ${text}">${icon}${text?'<small>'+text+'</small>':''}${i<0?'':'<em>'+ (i+1)+'队</em>'}</button>`);
    }
    return pins.join('');
  }
  /** 右下角的缩略图共享双方城旗归属，白框宽高等于实际可见范围。 */
  function mini(s){
    const {x,y,z}=s.field.view;
    const dots=A.coords.map((p,i)=>`<i class="f${s.owners[i]}" style="${pos(p)}"></i>`).join('');
    return `<button class="miniMap" aria-label="点选小地图跳转区域">${dots}<span style="${pos([x,y])};width:${100/z}%;height:${100/z}%"></span></button>`;
  }
  /** 固定工具栏不随地形放大，点击区域与视口保持相同大小。 */
  function tools(s){
    const {view:v,army,filter}=s.field,full=v.z===1;
    const status=full?'军略舆图':A.names[region(s)]+' · '+v.z.toFixed(1)+'×';
    return btn(full?'directory':'zoom:0',full?status:'‹ 全图 · '+status,'mapTool left')+
      btn('jump','+30 秒','mapTool right',s.phase==='end')+
      '<div class="zoomer">'+btn('zoom:1','＋','',v.z===Camera.max,'放大地图')+
      btn('zoom:-1','−','',full,'缩小地图')+'</div>'+
      (full?'':mini(s))+(v.z<Camera.detail?'':`<div class="layers">${btn('layers',filters[filter]+' · '+armies[army]+' ▾','',false,'地图图层与玩家路线')}</div>`);
  }
  /** 只移动地形元素，离开野外时 CSS 自动归位，避免上一次视角影响镇内出征。 */
  function render(s){
    const f=s.field,v=f.view,el=$('terrain'),detail=v.z>=Camera.detail;
    $('field').className='parchment outside'+(v.z>1?' magnify':'')+(detail?' closeup':'')+(v.z>=7.7?' large':'');
    el.style.setProperty('--size-map',100*v.z+'%');
    el.style.setProperty('--x-map',50-v.x*v.z+'%');el.style.setProperty('--y-map',50-v.y*v.z+'%');
    const m=March.render(s);
    put('paths',V.roads(s)+(detail?tracks:'')+(v.z>=1.85?streams:'')+m.paths);
    put('towns',landmarks(s));put('march',m.marks);put('tools',tools(s));
  }
  return {render,filters,armies,group,region,pct,find};
})();
