/** 常驻主导航。大世界和四个养成、管理页面共享编队和经济状态，切页不重建地图。 */
const Sections=(()=>{
  const V=Screen,A=Atlas,{btn,img,put,num,clock,$}=V;
  const pages=[
    ['lineup','face0','忍者'],['supply','summon','招募'],['field','moon','大世界'],
    ['clan','guild','组织'],['inventory','bag','背包']
  ];
  /** 资源条与地图上的活动入口分开，回到地图时仍保留用户倍率和选点。 */
  function header(s){
    const account=btn('settings',img('face0')+V.badge(s.side),'avatar',false,'切换阵营或重开');
    const resource=(key,title,n,act)=>btn(act,img(key)+'<span><small>'+title+'</small>'+num(n)+'</span>','stock');
    put('bar',account+resource('ninja','储备',s.reserve,'supply')+resource('coin','军粮',s.food,'inventory')+
      resource('ore','锻材',s.materials,'inventory')+btn('fieldTime','<b>'+clock(s.field.sec)+'</b><small>'+(s.pause?'已暂停':s.speed+'× 演练')+'</small>','clock'));
  }
  /** 组织页列示本组织在世界上的驻城与报名，前往时切回地图。 */
  function clan(s){
    const id=s.signed,held=A.city.filter(c=>s.holders[c.id]===s.key);
    const row=(name,value)=>'<div class="row"><span>'+name+'</span><b>'+value+'</b></div>';
    return [A.guild(s.key),row('所属阵营',A.factions[s.side])+row('我的职位','组织首领')+
      row('组织军需',num(s.stock))+row('当晚报名',id<0?'未报名':A.names[id])+
      '<h3>驻守城池</h3>'+(held.map(c=>btn('city:'+c.id,c.name+' · '+c.yield+' 军需 ›','listBtn')).join('')||'<p>暂未驻城。胜利阵营中贡献第一的组织获得驻城权。</p>')+
      btn(s.battle?'return':id<0?'fronts':'signed',s.battle?'回到战场':id<0?'前往大世界选城':'查看报名城','gold fill')];
  }
  /** 根据当前主导航项复用既有业务视图。页面内操作就地刷新，保持滚动位置。 */
  function render(s){
    const inMap=s.location==='field',page=inMap&&s.section!=='field';
    $('phone').classList.toggle('inWorld',inMap);
    $('phone').classList.toggle('inSection',page);
    $('sectionPage').hidden=!page;
    // 城内、野外与养成页复用同一排主导航，不把城战指令追加成独立页签。
    put('nav',pages.map(([key,icon,title])=>btn('section:'+key,img(icon)+'<span>'+title+'</span>',key===s.section?'now':'')).join(''));
    if(!inMap)return false;
    header(s);
    if(!page)return false;
    const [title,content]=s.section==='clan'?clan(s):FieldPanels.get(s,s.section)||Panels.get(s.section,s);
    put('sectionPage',`<div class="pageBanner"><h2>${title}</h2>${btn('guide','玩法手册 ›')}</div><div class="pageBody">${content}</div>`);
    put('coach',`<h2>${title}</h2><p>三支编队共用忍众储备。离开大世界后，行军、交战和占领继续计时。</p>
      <div class="row">${btn('section:field','回到大世界')+btn('fieldPause',s.pause?'继续':'暂停')}</div>`);
    return true;
  }
  return {render};
})();
