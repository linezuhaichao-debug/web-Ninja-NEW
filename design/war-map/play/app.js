/** 交互控制。页面只读本地资源，关闭或刷新演练时不写入游戏账号。 */
(()=>{
  const A=Atlas,B=Battle,C=Campaign,V=Screen,$=V.$;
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
    const panel=Panels.get(key,s);if(!panel)return;
    $('toast').hidden=true;
    $('popup-title').textContent=panel[0];$('paper').innerHTML=panel[1];
    if(!popup.open)popup.showModal();
    $('paper').scrollTop=0;
  }
  function close(){if(popup.open)popup.close();last=performance.now()}
  /** 选择与当前报名互相独立，查看新城不释放旧名额。 */
  function select(id){s.city=id;s.location='world';s.chosen=-1}
  /** 统一处理实时播放与快进后的个人提示。统计当前操作内的实得贡献。 */
  function progress(step){
    const u=V.hero(s),before={force:u.force,kills:u.kills,points:u.points};
    if(step===0)C.step(s);else C.advance(s,step);
    V.render(s);
    if(s.phase==='end')show('results');
    else if(u.force<before.force){
      const result=u.kills>before.kills?(u.at<0?'获胜回营':'击败敌队'):'战败回营';
      toast(result+' · 忍众 −200 · 贡献 +'+(u.points-before.points));
    }else if(step===0)toast('已推进 60 秒 · 暂未交手');
  }
  /** 处理 data-a 动作。所有影响资源和领地的操作交给战局或战季模块验证。 */
  function act(action){
    const [cmd,arg]=action.split(':'),n=Number(arg);
    const b=s.battle,u=V.hero(s);
    switch(cmd){
      case 'guide':close();guide.showModal();guide.querySelector('.document').scrollTop=0;return;
      case 'hideGuide':guide.close();return;
      case 'close':close();return;
      case 'reset':case 'siege':s=C.create(cmd==='siege'?s.side:n,cmd==='siege'?'siege':'start');carry=0;break;
      case 'art':s.art=!s.art;toast(s.art?'山河绘卷':'军略舆图');break;
      case 'world':s.location='world';if(!b)s.chosen=-1;break;
      case 'city':
        if(s.location==='world'&&s.city===n&&!popup.open){show('intel');return}
        if(b){s.city=n;s.location='world'}else select(n);
        break;
      case 'signed':select(s.signed);break;
      case 'confirm':{
        const err=C.register(s,s.city);
        if(err){toast(err);return}
        s.location='world';toast('报名成功 · 19:55 前可改报');break;
      }
      case 'cancel':C.cancel(s);toast('已撤销本次报名');break;
      case 'preview':s.location='town';s.chosen=Math.floor(A.city[s.city].towns.length/2);break;
      case 'confirmLock':if(C.lock(s))toast('报名已锁定 · 已抵达行营');break;
      case 'return':s.city=s.signed;s.location='town';if(s.chosen<0)s.chosen=Math.floor(b.towns.length/2);break;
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
      case 'recall':
        if(!B.home(b,u,'主动撤回')){toast('交战中无法撤回');return}
        toast('已回到行营');break;
      case 'hire':if(C.recruit(s,n)){show('supply');toast('招募成功 · 储备 +'+n,true)}return;
      case 'supplyNow':{
        const gain=C.supply(s);show('supply');toast('已调入 '+gain+' 忍众',true);V.render(s);return;
      }
      case 'claim':{
        const gain=C.claim(s);show('merit');toast('战勋 +'+gain,true);V.render(s);return;
      }
      case 'speed':s.speed=n;s.pause=false;break;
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
  document.addEventListener('pointerdown',()=>{held=true});
  for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,()=>{held=false});
  /** 只在可见且没有弹窗时推进。地图按钮按下期间保持位置稳定。 */
  setInterval(()=>{
    const now=performance.now(),dt=Math.min(1,(now-last)/1000);last=now;
    if(s.phase!=='fight'||held||s.pause||popup.open||guide.open||document.hidden)return;
    carry+=dt*s.speed;
    if(carry<1)return;
    const steps=Math.floor(carry);carry-=steps;
    progress(steps);
  },90);
  V.render(s);
})();
