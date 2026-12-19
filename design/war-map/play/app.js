/** 交互控制。页面只读本地资源，关闭或刷新演练时不写入游戏账号。 */
(()=>{
  const A=Atlas,B=Battle,C=Campaign,E=Expedition,V=Screen,$=V.$;
  let s=C.create(),notice,held=false,last=performance.now(),carry=0;
  const popup=$('popup'),guide=$('guide');
  /** 在当前可见的图层内播报短提示，避免被原生弹窗的遮罩覆盖。 */
  function toast(message,inPanel=false){
    (inPanel?popup:$('phone')).append($('toast'));
    clearTimeout(notice);$('toast').textContent=message;$('toast').hidden=false;
    notice=setTimeout(()=>{$('toast').hidden=true},2000);
  }
  /** 以新弹层替换当前内容，弹窗开启时由帧循环自动停表。 */
  function show(key){
    const panel=FieldPanels.get(s,key)||Panels.get(key,s);if(!panel)return;
    popup.dataset.panel=key;
    $('toast').hidden=true;
    $('popup-title').textContent=panel[0];$('paper').innerHTML=panel[1];
    if(!popup.open)popup.showModal();
    $('paper').scrollTop=0;
  }
  function close(){if(popup.open)popup.close();last=performance.now()}
  /** 主页面切换不变更相机、野外作业或报名。活动详情始终在地图上弹出。 */
  function page(key){
    if(s.phase==='end'){show('results');return}
    close();s.location='field';s.section=key;s.pick=-1;V.render(s);
    $('sectionPage').scrollTop=0;
  }
  /** 从清单前往地图或直接点城市。查看他城不会释放已报名名额。 */
  function inspectCity(id){
    const locate=s.location!=='field'||s.section!=='field'||popup.open;
    s.city=id;s.field.focus=null;
    if(locate)s.field.view=Camera.district(id);
    page('field');show('intel');
  }
  /** 统一处理实时播放与快进后的个人提示。统计当前操作内的实得贡献。 */
  function progress(step){
    const u=V.hero(s),before=u&&{force:u.force,kills:u.kills,points:u.points,away:u.away};
    const prev=s.field.log[0];
    if(s.phase==='fight'){
      if(step===0)C.step(s);else C.advance(s,step);
    }else if(s.phase!=='end')for(let i=0;i<step;i++)E.tick(s);
    V.render(s);
    if(s.phase==='end')show('results');
    else if(prev!==s.field.log[0]&&s.location==='field')toast(s.field.log[0].text);
    else if(u&&!before.away&&u.force<before.force){
      const result=u.kills>before.kills?(u.at<0?'获胜回营':'击败敌队'):'战败回营';
      toast(result+' · 忍众 −200 · 贡献 +'+(u.points-before.points));
    }else if(step===0)toast('已推进 60 秒 · 暂未交手');
  }
  /** 定位任务时，优先回到已派出的编队，否则选择一支兵力足够的空队。 */
  function focus(id,locate=true){
    s.location='field';s.section='field';s.field.focus=id;
    const site=Districts.sites[id];
    if(s.field.filter!=='all'&&Panorama.group(site.kind)!==s.field.filter)s.field.filter='all';
    if(locate)Camera.look(s,site.point);
    const assigned=E.assigned(s,id);
    const free=i=>!s.squads[i].job&&!E.busy(s,i)&&s.squads[i].force>=1000;
    const i=assigned>=0?assigned:free(s.slot)?s.slot:s.squads.findIndex((q,n)=>free(n));
    if(i>=0)C.choose(s,i);
  }
  /** 处理 data-a 动作。所有影响资源和领地的操作交给战局或战季模块验证。 */
  function act(action){
    const [cmd,arg]=action.split(':'),n=Number(arg);
    const b=s.battle,u=V.hero(s);
    switch(cmd){
      case 'section':page(arg);return;
      case 'lineup':s.pick=-1;show('lineup');return;
      case 'fronts':page('field');show('list');return;
      case 'relicList':s.field.grade=arg||'all';show('relicList');return;
      case 'relics':show('relics');return;
      case 'relicRules':case 'standing':case 'guard':show(cmd);return;
      case 'inspect':focus(arg,false);V.render(s);show('launch');return;
      case 'swap':Formation.swap(s,n);if(popup.open)show('lineup');V.render(s);return;
      case 'world':case 'field':page('field');return;
      case 'locateSite':focus(arg);break;
      case 'target':focus(arg,false);V.render(s);show('detail');return;
      case 'region':
        s.field.catalog='near';s.field.focus=null;s.field.view=Camera.district(n);break;
      case 'zoom':{
        const f=s.field,{x,y,z}=f.view;
        const levels=[1,1.9,3.25,5,7,Camera.close,12,Camera.max];
        const scale=n===1?levels.find(v=>v>z+.001)||Camera.max:n===-1?levels.findLast(v=>v<z-.001)||1:1;
        Camera.look(s,[x,y],scale);
        if(scale<Camera.detail)f.focus=null;
        break;
      }
      case 'march':s.field.inspect=n;show('march');return;
      case 'filter':s.field.filter=arg;s.field.focus=null;V.render(s);show('layers');return;
      case 'army':s.field.army=n;V.render(s);show('layers');return;
      case 'catalog':s.field.catalog=arg;show('directory');return;
      case 'locate':if(s.squads[n].job)focus(s.squads[n].job.id);break;
      case 'squad':
        C.choose(s,n);
        if(s.location==='field'&&s.squads[n].job)focus(s.squads[n].job.id);
        if(s.location==='town'&&b){
          const selected=B.me(b);
          if(selected.to>=0||selected.at>=0)s.chosen=Math.max(selected.to,selected.at);
        }
        break;
      case 'chooseSupply':case 'chooseOrder':C.choose(s,n);V.render(s);if(popup.open)show(cmd==='chooseOrder'?'launch':'supply');return;
      case 'road':s.field.risk=!!n;V.render(s);show('detail');return;
      case 'execute':{
        const error=E.send(s,s.field.focus);
        if(error){toast(error,true);return}
        s.pause=false;toast((s.slot+1)+'队出发 · '+E.label(s.field.focus));break;
      }
      case 'withdraw':
        C.choose(s,n);if(E.recall(s)){s.pause=false;toast('编队正在返营')}break;
      case 'jump':close();s.field.running=true;progress(30);return;
      case 'fieldPause':s.field.running=true;s.pause=!s.pause;break;
      case 'guide':close();guide.showModal();guide.querySelector('.document').scrollTop=0;return;
      case 'hideGuide':guide.close();return;
      case 'close':close();return;
      case 'reset':case 'siege':s=C.create(cmd==='siege'?s.side:n,cmd==='siege'?'siege':'start');carry=0;break;
      case 'city':inspectCity(n);return;
      case 'signed':inspectCity(s.signed);return;
      case 'confirm':{
        const err=C.register(s,s.city);
        if(err){toast(err);return}
        page('field');show('intel');toast('报名成功 · 19:55 前可改报',true);return;
      }
      case 'cancel':C.cancel(s);V.render(s);show('intel');toast('已撤销本次报名',true);return;
      case 'preview':s.location='town';s.chosen=Math.floor(A.city[s.city].towns.length/2);break;
      case 'confirmLock':if(C.lock(s))toast('报名已锁定 · '+B.free(s.battle).length+' 队可用');break;
      case 'return':s.section='field';s.city=s.signed;s.location='town';if(s.chosen<0)s.chosen=Math.floor(b.towns.length/2);break;
      case 'town':if(n===s.chosen){show('townInfo');return}s.chosen=n;break;
      case 'start':C.start(s);carry=0;toast('开战 · 选择目标后派遣部队');break;
      case 'order':
        b.order=b.order===s.chosen?-1:s.chosen;
        B.record(b,b.order===-1?'撤销集结军令':'集结军令 · '+b.towns[b.order].name);
        toast(b.order===-1?'已撤销军令':'军令已发 · 你仍需手动出征');break;
      case 'follow':s.chosen=b.order;break;
      case 'send':
        if(s.phase!=='fight'||!B.send(b,u,s.chosen)){toast('当前队伍不能出征');return}
        s.pause=false;toast('已出征 · '+b.towns[s.chosen].name);break;
      case 'sendAll':{
        if(s.phase!=='fight')return;
        const sent=B.free(b).filter(team=>B.send(b,team,s.chosen));
        s.pause=false;toast(sent.length+' 队齐发 · '+b.towns[s.chosen].name);break;
      }
      case 'recall':
        if(!B.home(b,u,'主动撤回')){toast('交战中无法撤回');return}
        toast('已回到行营');break;
      case 'hire':if(C.recruit(s,n)){V.render(s);if(popup.open)show('supply');toast('招募成功 · 储备 +'+n,popup.open)}return;
      case 'supplyNow':{
        const gain=C.supply(s);V.render(s);if(popup.open)show('supply');toast('已调入 '+gain+' 忍众',popup.open);return;
      }
      case 'claim':{
        const gain=C.claim(s);show('merit');toast('战勋 +'+gain,true);V.render(s);return;
      }
      case 'speed':s.speed=n;s.pause=false;s.field.running=true;break;
      case 'pause':s.pause=!s.pause;break;
      case 'step':close();progress(0);return;
      case 'finish':C.advance(s,B.END);V.render(s);show('results');return;
      case 'next':C.next(s);carry=0;toast('已按昨夜战果更新战线');break;
      default:show(cmd);return;
    }
    close();V.render(s);
  }
  document.addEventListener('click',e=>{
    const chapter=e.target.closest('#guide .toc a');
    if(chapter){
      // 只滚动手册自身，不改变试玩地址，也不让移动端的返回手势跳到上一个章节。
      e.preventDefault();
      const section=$(chapter.hash.slice(1));
      section?.scrollIntoView({block:'start',behavior:'instant'});
      return;
    }
    const el=e.target.closest('button[data-a]');
    if(el&&!el.disabled)act(el.dataset.a);
    else if(e.target===popup||e.target===guide){
      const rect=e.target.getBoundingClientRect();
      if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)e.target.close();
    }
  });
  Camera.bind(()=>s,FieldView.render);
  const fingers=new Set();
  document.addEventListener('pointerdown',e=>{fingers.add(e.pointerId);held=true});
  for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,e=>{
    if(name==='blur')fingers.clear();else fingers.delete(e.pointerId);
    held=!!fingers.size;
  });
  /** 只在可见且没有弹窗时推进。地图按钮按下期间保持位置稳定。 */
  setInterval(()=>{
    const now=performance.now(),dt=Math.min(1,(now-last)/1000);last=now;
    if(s.phase==='end'||(s.phase!=='fight'&&!s.field.running)||held||s.pause||popup.open||guide.open||document.hidden)return;
    carry+=dt*s.speed;
    if(carry<1)return;
    const steps=Math.floor(carry);carry-=steps;
    progress(steps);
  },90);
  V.render(s);
})();
