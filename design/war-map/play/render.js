/** 城战界面组件。地图、行军、城内状态均从战局读取，渲染函数不修改战局。 */
const Screen=(()=>{
  const A=Atlas,B=Battle;
  const $=id=>document.getElementById(id);
  /** 仅在内容变化时替换，避免静态导航丢失焦点。 */
  function put(id,html){const node=$(id);if(node.memo!==html){node.innerHTML=html;node.memo=html}}
  const pad=n=>String(n).padStart(2,'0');
  const clock=sec=>pad(Math.floor(sec/60))+':'+pad(sec%60);
  const img=k=>`<i class="pic i-${k}" aria-hidden="true"></i>`;
  const btn=(act,text,cl='',disable=false,aria='')=>`<button data-a="${act}" class="${cl}" ${disable?'disabled':''} ${aria?'aria-label="'+aria+'"':''}>${text}</button>`;
  const pos=([x,y])=>`left:${x}%;top:${y}%`;
  const badge=side=>`<span class="badge f${side}">${side<0?'中':A.factions[side][0]}</span>`;
  const seats=(s,id,side)=>s.lists[id]?.[side].length??0;
  const phaseName=s=>({signup:'报名中',ready:'备战中',fight:s.pause?'已暂停':'交战中',end:'已结算'})[s.phase];
  const role=(s,id)=>s.plan.active.includes(id)?(s.owners[id]===s.side?'守':'攻'):'';
  const townName=(c,k)=>c.towns[k];
  const forceInfo=n=>{
    const [,loss,extra]=A.penalty(n);
    return n<1000?'兵力不足，先回营补员':loss?'伤疗 −'+loss+'% · 承伤 +'+extra+'%':'战力正常';
  };
  const hero=s=>s.battle?B.me(s.battle):null;
  const available=s=>s.battle?A.rewards.filter(([n])=>B.profile(s.battle).points>=n&&!s.claimed.includes(n)):[];
  const num=n=>Math.round(n).toLocaleString('zh-CN');
  const bar=(now,max,cl='')=>`<span class="meter ${cl}"><i style="width:${Math.min(now/max*100,100)}%"></i></span>`;
  const back=()=>btn('world','‹ 沙盘','back');

  /** 顶栏时间与双方领土或积分。世界图显示实际领土，城内只显示当场战果。 */
  function top(s){
    const b=s.battle,field=s.location==='field',world=s.location!=='town',c=A.city[s.city];
    const time=field&&s.phase!=='fight'?clock(s.field.sec):({signup:'19:30',ready:'19:55',fight:b?clock(B.END-b.sec):'',end:'20:30'})[s.phase];
    const tip=field?(s.pause?'暂停':s.phase==='fight'?'城战中':'野外')+' · '+s.speed+'×':phaseName(s)+(s.phase==='fight'?' · '+s.speed+'×':'');
    const left=world?btn('settings',img('face0')+badge(s.side),'avatar','', '切换阵营或重新演练'):back();
    put('bar',left+`<div class="title"><small>${world?'沙盘':'城战'}</small><h1>${world?'月轮川':c.name}</h1></div>`+
      btn(field?'fieldTime':s.phase==='fight'?'time':'help',`<b>${time}</b><small>${tip}</small>`,'clock')+btn('guide','?','help',false,'查看玩法手册'));
    const rates=b?B.rate(b):[0,0];
    const panel=[0,1].map(side=>{
      const count=s.owners.filter(f=>f===side).length;
      const value=world?count+'城':(b?.score[side]||0);
      const detail=world?s.owners.reduce((n,f,i)=>n+(f===side?A.city[i].towns.length:0),0)+'镇':'+'+rates[side]+'/秒';
      return `<div class="army f${side}">${badge(side)}<b>${value}</b><span>${detail}</span></div>`;
    });
    put('score',panel[0]+(field?btn('directory','野外情报','scoreMid'):btn(world?'list':b?'scoreboard':'intel',world?'今夜六城':b?rates.join(' ∶ ')+' 镇':'城池情报','scoreMid'))+panel[1]);
  }

  /** 根据十二城归属 f 生成军略舆图的阵营色块和边界，和城旗一起随战果刷新。 */
   function domains(f){
   const reverse=path=>[...path].reverse(),turn=path=>path.map(([x,y])=>[100-x,100-y]);
   // 用同一组折线描出两侧地形。西侧多出鸦见城，东侧旋转对应雾隐城。
   const head=[[9,16],[16,17],[25,15],[34,17],[41,16],[50,18],[59,16],[66,17],[73,15],[81,17],[88,16]];
   const wallL=[[32,20],[35,23],[33,28],[34,33]], wallR=[[68,20],[65,23],[67,29],[66,33]];
   const hill=[[8,33],[16,35],[22,32],[26,34],[30,32],[34,33]];
   const valley=[[34,33],[41,35],[47,32],[55,34],[61,32],[66,33]];
   const roadL=[[32,37],[35,40],[33,45],[34,50]],roadR=[[65,36],[67,39],[66,42]];
   const side=[[8,58],[16,59],[21,57],[25,59],[30,56],[34,58]];
   const rise=[[34,58],[32,55],[35,53],[34,50]];
   const mid=[[34,50],[40,51],[46,49],[50,50],[54,51],[60,49],[66,50]];
   const regions=[
     [...head,[79,13],[72,7],[62,5],[51,4],[41,5],[28,6],[23,10],[15,10]],
     [...head.slice(0,4),...wallL,...reverse(hill),[11,29],[8,25],[12,21]],
     [...head.slice(3,8),...wallR,...reverse(valley),...reverse(wallL)],
     [...head.slice(7),[84,22],[89,28],[86,32],[90,37],...turn(side),...reverse(roadR),...reverse(wallR)],
     [...hill,...roadL,...reverse(rise),...reverse(side),[10,53],[6,47],[10,41],[7,38]],
     [...valley,...roadR,...turn(rise),...reverse(mid),...reverse(roadL)]
   ];
   const plane=(i,points)=>'<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+(f[i]?'#ff7156':'#65cfff')+'" fill-opacity=".34" stroke="'+(f[i]?'#981d38':'#135282')+'" stroke-width="1.15" stroke-opacity=".58" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>';
   const svg=regions.map((shape,i)=>plane(i,shape)+plane(A.mirror(i),turn(shape))).join('');
   return '<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">'+svg+'</svg>';
 }

  /** 根据世界路网绘制常规道路、选中道路和临时忍道。 */
  function roads(s){
    const id=s.city,f=s.owners,t=s.plan;
    const next=s.phase==='end'||s.location==='field'?[]:t.enemy[id];
    let art=domains(f);
    let bright='';
    A.roads.forEach(([a,b],i)=>{
      const [x,y]=A.coords[a],[u,v]=A.coords[b],d=i===9?0:i%2?1.7:-1.7;
      const path=`M${x} ${y} Q${(x+u)/2+(x===u?d:0)} ${(y+v)/2+(y===v?d:0)} ${u} ${v}`;
      art+=`<path d="${path}" class="road"/><path d="${path}" class="pave"/>`;
      if((a===id&&next.includes(b))||(b===id&&next.includes(a)))bright+=`<path d="${path}" class="route"/>`;
    });
    for(const [a,b] of s.phase==='end'?[]:t.secrets){
      const [x,y]=A.coords[a],[u,v]=A.coords[b],outer=b===4?4:96;
      const d=`M${x} ${y} C${outer} ${y} ${outer} ${y} ${outer} ${(y+v)/2} S${outer} ${v} ${u} ${v}`;
      bright+=`<path class="tunnel" d="${d}"/><path class="thread" d="${d}"/>`;
    }
    return art+bright;
  }
  /** 在军略舆图上叠放阵营旗帜和报名标记。data-a 对应城池编号。 */
  function world(s){
    $('field').className='parchment';
    put('paths',roads(s));put('march','');
    put('towns',A.city.map(c=>{
      const id=c.id,side=s.owners[id],act=role(s,id),sel=s.city===id,kind=c.base?'home':c.big?'keep':'gate';
      const full=s.phase==='signup'&&act&&s.signed!==id&&seats(s,id,s.side)>=c.limit;
      const tag=s.phase==='end'?(act?'战':''):act;
      const seal=s.signed===id?'报':full?'满':'';
      const info=`${c.name}，${A.factions[side]}，${act?tag:'未开放'}${seal}`;
      return `<button data-a="city:${id}" class="place f${side} ${kind} ${sel?'selected':''} ${act?'live':''}" style="${pos(A.coords[id])}" aria-label="${info}" aria-pressed="${sel}">
        <span class="piece"><i class="standard">${A.factions[side][0]}</i>${seal?'<i class="seal '+(full?'':'signed')+'">'+seal+'</i>':''}</span>
        <span class="placeName">${c.name}${tag?'<b>'+tag+'</b>':''}</span></button>`;
    }).join(''));
    put('tools',btn('list','战线','mapTool right')+
      (s.phase==='end'?'':s.plan.secrets.map(([a,b])=>`<span class="secret" style="left:${b===4?4:96}%;top:${a===0?23:77}%">忍道</span>`).join('')));
    const c=A.city[s.city],id=c.id,open=s.plan.active.includes(id),mine=id===s.signed,full=seats(s,id,s.side)>=c.limit;
    const action=mine?'lock':full?'intel':'register';
    const title=btn('intel',`<strong>${c.name}</strong><small>${c.towns.length}镇 · ${c.feature} ›</small>`,'label');
    const counts=open?`<div class="counts">${[0,1].map(i=>`<span class="f${i}">${badge(i)}${seats(s,id,i)}/${c.limit}</span>`).join('')}</div>`:'<b>休战</b>';
    let info,actions;
    if(s.phase==='signup'){
      info=mine?'已报 '+c.name+' · 19:55 前可改报':s.signed>=0?'已报 '+A.names[s.signed]+' · 点城可改报':open?A.guild(s.key)+' · 首领 · 今晚可报一城':s.plan.enemy[id].length?'已有邻敌，本线今日另选两城':'后方城池，与敌方未接壤';
      const caption=mine?'进入备战':!open?'未开放':full?'名额已满':s.signed>=0?'改报此城':'组织报名';
      actions=btn('preview','查看城内','jade')+btn(action,caption,'gold',!open);
      if(!mine&&s.signed>=0)info=btn('signed',info+' ›','textLink');
    }else{
      info=s.phase==='end'?'战果已揭晓 · 点击查看六城归属':'已锁定 '+A.names[s.signed]+' · '+A.guild(s.key);
      actions=btn('intel','城池情报','jade')+(s.phase==='end'?btn('results','查看结算','gold'):btn('return','返回战场','gold'));
    }
    put('orders',`<div class="row cityLine">${title}${counts}</div><div class="note">${info}</div><div class="actions">${actions}</div>`);
  }

  /** 计算单条弧线上时刻 t 的行军坐标。出发点与终点使用画布百分比。 */
  function arc(side,to,c,t=0){
    const [x,y]=A.camps[side],[u,v]=c.points[to],mx=(x+u)/2+(side?-6:6),my=(y+v)/2;
    return {path:`M${x} ${y} Q${mx} ${my} ${u} ${v}`,point:[(1-t)**2*x+2*t*(1-t)*mx+t*t*u,y+(v-y)*t]};
  }
  /** 友军和敌军同路合并为一支示意队伍，玩家在地图上独立显示。 */
  function march(s,c,b,u){
    let routes='',marks='',seen=new Set();
    if(s.phase==='end'){put('paths','');put('march','');return}
    if(!u||(u.to<0&&u.at<0))routes+=`<path d="${arc(s.side,s.chosen,c).path}" class="ghost"/>`;
    if(b&&s.phase==='fight'){
      const units=b.units.filter(v=>v.to>=0).sort((a,z)=>Number(z.self)-Number(a.self));
      for(const v of units){
        if(c.type===4&&b.sec%120<30&&v.side!==s.side)continue;
        const key=v.side+'-'+v.to+(v.self?'-'+v.slot:'');if(seen.has(key))continue;
        seen.add(key);
        const a=arc(v.side,v.to,c,(b.sec-v.start)/(v.arrive-v.start));
        routes+=`<path class="walk f${v.side} ${v.self?'self':''}" d="${a.path}"/>`;
        if(v.self)a.point[0]+=(v.slot-1)*6;
        marks+=`<div class="marcher f${v.side} ${v.self?'own':''}" style="${pos(a.point)}">${v.self?v.slot+1:A.factions[v.side][0]}</div>`;
      }
    }
    put('paths',routes);put('march',marks);
  }

  /** 绘制城内可点目标、旗帜进度和双营。预览模式没有战斗实例。 */
  function town(s){
    const c=A.city[s.city],b=s.battle,u=hero(s),k=s.chosen,sec=b?.sec||0;
    $('field').className=(c.big?'seven':'five')+(c.type===4&&sec%120<30?' fog':'');
    const nodes=c.towns.map((name,i)=>{
      const t=b?.towns[i],flag=t?.flag??-1;
      const score=t?.progress??0,progress=Math.abs(score)/30*50;
      const myHere=b?.units.filter(v=>v.self&&v.at===i).map(v=>v.slot+1).join('·');
      const fights=s.phase==='fight'&&t.count[0]&&t.count[1];
      return `<button data-a="town:${i}" style="${pos(c.points[i])}" class="point f${flag} ${k===i?'selected':''}" aria-label="${name}，${flag<0?'中立':A.factions[flag]}">
        <span class="flagname">${badge(flag)}${name}</span>
        ${b?`<span class="tug"><i style="left:${score>0?50-progress:50}%;width:${progress}%" class="f${score>=0?0:1}"></i></span>
        <span class="troopCount"><span>${t.count[0]}</span>${fights?img('swords'):' · '}<span>${t.count[1]}</span></span>`:''}
        ${myHere||(s.phase!=='end'&&b?.order===i)?`<i class="mark">${myHere||'令'}</i>`:''}</button>`;
    }).join('');
    const camps=[0,1].map(side=>`<button class="camp f${side}" data-a="${side===s.side?'supply':'scoreboard'}" style="${pos(A.camps[side])}">${A.factions[side]}行营</button>`).join('');
    put('towns',camps+nodes);march(s,c,b,u);
    const timer=s.phase==='fight'?btn('time',(s.pause?'暂停':s.speed+'×')+' ▸','mapTool right'):'';
    const signal=b?.order>=0&&s.phase!=='end'?btn('follow','军令 · '+c.towns[b.order],'signal'):'';
    put('tools',timer+signal);
    const target=b?.towns[k],travel=A.eta(c,k,s.side,sec);
    const task=target?.flag===s.side?'驻守':target?.flag===1-s.side?'攻占':'夺旗';
    const lead=btn('townInfo',`<strong>${townName(c,k)}</strong><small>${task} · ${travel}秒 ›</small>`,'label');
    const status=b?btn('supply',`${img('ninja')}<b>${s.force}</b> / 2000 ›`,'shortForce'):'<b>城内预览</b>';
    let info,actions;
    if(!b){
      const full=seats(s,c.id,s.side)>=c.limit,open=s.plan.active.includes(c.id),mine=s.signed===c.id;
      info=c.feature+' · '+c.effect;
      actions=back()+btn(mine?'lock':'register',mine?'进入备战':!open?'未开放':full?'名额已满':s.signed>=0?'改报此城':'组织报名','gold',!open||full&&!mine);
    }else if(s.phase==='end'){
      info='终场已锁定 · 三队贡献 '+B.profile(b).points;
      actions=btn('merit','战功奖励','jade')+btn('results','六城结算','gold');
    }else{
      const inFight=!!u.duel,away=u.at>=0||u.to>=0;
      let action='dispatch',text='派遣部队';
      info=sec%120<30?c.feature+' · '+c.effect:'行营待命 · 点镇查看行军时间';
      if(s.phase==='ready'){action='start';text='开始城战';info='可提前发军令 · 外勤队结束后入营'}
      else if(u.away){action='field';text='查看外勤';info=(s.slot+1)+'队正在'+Expedition.label(s.squads[s.slot].job.id)+' · 可切换空队'}
      else if(inFight){
        const foe=b.units[u.duel.team[1-u.side]],left=15-b.sec+u.duel.start;
        info=`<span class="duel">${s.slot+1}队 · ${Formation.heroes[s.squads[s.slot].heroes[0]]} ${img('swords')} ${foe.name}${img('face'+foe.portrait)}<b>${left}秒</b></span>`;
        action='duel';text='查看交战';
      }else if(away){
        info=u.to>=0?'正向'+c.towns[u.to]+'行军 · 还需 '+(u.arrive-sec)+' 秒':'驻守'+c.towns[u.at]+' · '+u.streak+'连胜 · 贡献 '+u.points;
        action='recall';text='撤回行营';
      }else if(u.force<1000){action='supply';text='招募补员';info='不足 1,000 忍众，补足后可出征'}
      else if(u.force<1600)info=forceInfo(u.force);
      actions=btn('rally',b.order===k?'撤销军令':'集结军令','jade')+btn(action,text,'gold');
    }
    put('orders',`<div class="row cityLine">${lead}${status}</div><div class="note">${info}</div><div class="actions">${actions}</div>`);
  }
  /** 根据赛程给出下一步操作。桌面提示和手机帮助共用。 */
  function coaching(s){
    const u=hero(s),b=s.battle,c=b?.city??A.city[s.city];
    if(s.phase==='signup')return s.signed<0?['选一城，代表组织报名','蓝地归甲贺，红地归伊贺。点城旗看名额。标有「攻」「守」的城都能报，标「满」的城已无空位。']:['已报'+A.names[s.signed],'报名期可换城。进入备战后，组织名单锁定。'];
    if(s.phase==='ready')return ['在行营决定第一步','点镇看行军时间。发军令可让队友向目标集结，自己的队伍由你派遣。'];
    if(s.phase==='end')return [A.factions[s.outcome.own.winner]+'赢得'+c.name,'查看个人战功和城主归属，再进入下一晚。'];
    if(u.away)return ['本队外勤中','切换空闲编队即可出兵，外勤结束后本队自动回营。'];
    if(u.duel)return ['正在'+c.towns[u.at]+'交战','本次对战结束扣 200 忍众。战败或三连胜自动回营。'];
    if(u.to>=0)return ['行军至'+c.towns[u.to],'带金圈的数字是你的队伍。行军不扣忍众。'];
    if(u.at>=0)return [c.towns[u.at]+'驻守中','可继续迎敌，或撤回行营再转攻其他镇。得分只看控镇时间。'];
    if(u.force<1600)return ['回营补充忍众','在招募所补兵。储备不足就先消耗军粮招募。'];
    return ['点镇，派遣你的队伍','每占一镇每秒加 1 分。点右上方倒计时可暂停、加速或跳至结算。'];
  }
  function render(s){
    const b=s.battle,u=b&&B.profile(b),worldView=s.location==='world';
    top(s);FieldView.squads(s);
    if(s.location==='field'){FieldView.render(s);return}
    if(worldView)world(s);else town(s);
    const alerts=available(s).length;
    put('nav',[
      ['field','fox','野外'],[worldView&&b?'return':'world','swords',worldView&&b?'回战场':'城战'],['lineup','face0','编队'],
      ['supply','ninja','招募所'],['merit','star','战功'],[s.phase==='end'?'results':'log','scroll',s.phase==='end'?'结算':'战报']
    ].map(([act,k,title],i)=>btn(act,img(k)+'<span>'+title+'</span>'+(i===4&&alerts?'<i class="dot">'+alerts+'</i>':''),i===1?'now':'')).join(''));
    const [title,note]=coaching(s),stage=['signup','ready','fight','end'].indexOf(s.phase);
    const recent=b?.log.slice(0,3).map(e=>`<li><time>${clock(e.sec)}</time>${e.text}</li>`).join('')||'';
    const notes=s.phase==='signup'?'每晚每方开放 20 个组织名额。首领或副首领报名，成员自由出征。':'按本城累积控镇积分决胜。胜方贡献第一的组织获得驻城权。';
    put('coach',`<div class="row"><b>第 ${s.day} 夜</b><span>${A.factions[s.side]} · ${A.guild(s.key)} · 首领</span></div>
      <div class="flow">${['报名','备战','攻防','结算'].map((x,i)=>`<span class="${i===stage?'on':i<stage?'past':''}">${x}</span>`).join('')}</div>
      <h2>${title}</h2><p>${note}</p><div class="divider"></div>
      ${b?`<div class="row"><b>战功 ${u.points}</b><span>击败 ${u.kills}　战败 ${u.deaths}</span></div><ul>${recent}</ul>`:`<div class="coachList">${s.plan.pairs.map(([a,z],i)=>`<div><span>${A.fronts[i]}</span>${[a,z].map(id=>btn('city:'+id,badge(s.owners[id])+A.names[id])).join('')}</div>`).join('')}</div>`}
      <p class="asideNote">${notes}</p>${s.phase==='fight'?`<div class="row">${btn('pause',s.pause?'继续':'暂停')+btn('time',s.speed+'× 倍速')+btn('skip','推演至结算')}</div>`:''}`);
  }
  return {render,$,put,roads,pos,btn,img,bar,badge,seats,hero,available,forceInfo,clock,phaseName,coaching,num};
})();
