/** 只管理野外地图的路线与移动物件。本人路线取自派遣记录，其他玩家为本地行军演练。 */
const March=(()=>{
  const A=Atlas,D=Districts,E=Expedition,{pos}=Screen;
  const names='松风 千澄 青崖 雪弥 雁归 藤七 苍羽 飞燕 夕照 白露 千鸟 绯樱 霜月 八云 叶舟 羽衣 凛音 弦月 秋鹿 晴海 桔梗 夜雨 碧川 卯月'.split(' ');
  const showSide=(s,side)=>[true,side===s.side,side!==s.side,false][s.field.army];
  const poly=(points,cl)=>`<polyline class="trail ${cl}" points="${points.map(a=>a.join(',')).join(' ')}"/>`;
  /** 输入城号与路线编号，给出本秒的行军者、目的地、方向和预计抵达时间。 */
  function party(s,index){
    const cid=Math.floor(index/6),i=index%6,side=i%2;
    const ids=D.regions[cid],target=ids[[8,5,21,11,24,1][i]];
    const end=D.sites[target].point,from=A.coords[cid],duration=34+index%5*6;
    const age=(s.field.sec+index*13)%duration;
    const start=i===2||i===5?D.sites[ids[i===2?2:18]].point:from;
    const mid=[(start[0]+end[0])/2+(i%2?-.68:.72),(start[1]+end[1])/2];
    const path=[start,mid,end];
    return {path,target,side,duration,name:names[(index*7)%names.length],eta:duration-age,point:E.along(path,age/duration)};
  }
  /** 名牌与目标过近时只画方向箭头，避免盖住点击区域。以屏幕像素判断，缩放后重新计算。 */
  function spaceForName(s){
    const f=s.field,v=f.view,box=Screen.$('mapWindow');
    const dx=box.clientWidth*v.z/100,dy=box.clientHeight*v.z/100;
    const blocked=A.coords.map(p=>[p,68,40]);
    for(const id of D.ids){
      const {point,kind:k}=D.sites[id];
      if(!Camera.visible(v,point,30)||f.filter!=='all'&&D.group(k)!==f.filter)continue;
      const p=k==='raid'?E.along(D.sites[id].route,E.carriage(s,id).ratio):point;
      blocked.push([p,43,k==='scout'?23:33]);
    }
    return p=>{
      if(blocked.some(([q,x,y])=>Math.abs(q[0]-p[0])*dx<x&&Math.abs(q[1]-p[1])*dy<y))return false;
      blocked.push([p,55,25]);return true;
    };
  }
  /** 顶部和红蓝地界保持可读，只展示视口相交的路段与队标。 */
  function render(s){
    const f=s.field,v=f.view,paths=[],marks=[],detailed=v.z>=Camera.detail;
    const visible=p=>Camera.visible(v,p);
    if(detailed){
      const allows=spaceForName(s),clear=Camera.clearArea(v,Screen.$('mapWindow'));
      for(let i=0;i<A.city.length*6;i++){
        const m=party(s,i);
        if(!showSide(s,m.side)||!m.path.some(visible))continue;
        const remaining=m.eta*2>m.duration?m.path.slice(1):m.path.slice(2);
        paths.push(poly([m.point,...remaining],'platoon f'+m.side));
        if(!visible(m.point)||!clear(m.point))continue;
        const text=A.factions[m.side][0]+'·'+m.name;
        if(!allows(m.point)){
          const [x,y]=m.path.at(-1),angle=Math.atan2(y-m.point[1],x-m.point[0]);
          marks.push(`<i class="direction f${m.side}" style="${pos(m.point)};rotate:${angle}rad"></i>`);continue;
        }
        marks.push(`<button class="column f${m.side}" data-a="march:${i}" style="${pos(m.point)}" aria-label="${text}行军，${m.eta}秒后抵达"><span>${text}</span></button>`);
      }
    }
    const open=Camera.clearArea(v,Screen.$('mapWindow'));
    if(detailed)for(const id of D.lanes){
      const {route}=D.sites[id],a=E.carriage(s,id);
      if(f.filter!=='all'&&f.filter!=='cart'&&f.focus!==id||!route.some(visible))continue;
      const xy=E.along(route,a.ratio);
      paths.push(poly(route,'cartPath'));
      if(a.age>=105||!visible(xy)||!open(xy))continue;
      marks.push(`<button class="wagon ${f.focus===id?'pinned':''}" data-a="target:${id}" style="${pos(xy)}" aria-label="${D.code(id)}，${a.age<90?'还剩 '+(90-a.age)+' 秒':'已到截击点'}"><i class="sprite tile2"></i><small>敌车</small></button>`);
    }
    if(f.focus&&E.assigned(s,f.focus)<0)paths.push(poly(E.plot(s,f.focus).path,'previewLine'));
    for(const {job:j} of E.jobs(s)){
      const back=j.stage==='back',ratio=(f.sec-j.start)/Math.max(1,j.until-j.start);
      paths.push(poly(j.path,back?'returning':'personal'));
      const xy=E.along(j.path,back?(1-ratio)*j.ratio:j.stage==='out'?ratio:1);
      if(!visible(xy)||detailed&&!back&&j.stage!=='out')continue;
      const cart=E.kind(j.id)==='cart'&&detailed;
      const caption=cart?'<i class="sprite tile2"></i><b>'+(j.slot+1)+'队</b>':j.slot+1;
      const unit=`<i class="runner ${cart?'myCart':'team'+j.slot}">${caption}</i>`;
      marks.push(`<button class="ownMarch" data-a="inspect:${j.id}" style="${pos(xy)}" aria-label="${j.slot+1}队 · ${D.code(j.id)}">${unit}</button>`);
    }
    return {paths:paths.join(''),marks:marks.join('')};
  }
  return {render,party};
})();
