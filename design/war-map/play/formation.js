/** 编队仅使用演练名册。前三队各有独立的三名忍者与一只通灵兽，前六名来自现有角色表。 */
const Formation=(()=>{
  const heroes=['赤影','雪樱','岩藏','夜蝶','雷牙','空山','枫音','苍石','风弥'];
  const pets=['稻荷狐','雪狛','太鼓狸'];
  const locked=(s,i)=>!!s.squads[i].job||Expedition.busy(s,i);
  /** 编号 0～11 为三排四格。只能在待命队伍间对调同种槽位，不复制英雄和通灵兽。 */
  function swap(s,k){
    if(!Number.isInteger(k)||k<0||k>=12||locked(s,Math.floor(k/4)))return false;
    const a=s.pick;
    if(a==null||a<0||(a%4===3)!==(k%4===3)){s.pick=k;return false}
    s.pick=-1;
    if(locked(s,Math.floor(a/4))||a===k)return false;
    const x=s.squads[Math.floor(a/4)],y=s.squads[Math.floor(k/4)];
    if(k%4===3)[x.pet,y.pet]=[y.pet,x.pet];
    else [x.heroes[a%4],y.heroes[k%4]]=[y.heroes[k%4],x.heroes[a%4]];
    return true;
  }
  /** 呈现本队成员。试用角色以字印代替正式立绘。 */
  function summary(s,i,edit=false){
    const q=s.squads[i],sealed=locked(s,i);
    const cells=[...q.heroes,q.pet].map((id,j)=>{
      const pet=j===3,name=(pet?pets:heroes)[id],trial=!pet&&id>=6;
      const face=trial||pet&&id===2?`<i class="subFace">${name[0]}</i>`:Screen.img(pet?'pet'+id:'hero'+id);
      const label=face+`<span>${name}${trial?'<em>试</em>':''}</span>`;
      const key=4*i+j;
      return edit?Screen.btn('swap:'+key,label,(s.pick===key?'active ':'')+(pet?'pet':''),sealed):'<div>'+label+'</div>';
    });
    return `<div class="row"><b>${i+1}队 · ${FieldView.status(s,i)}</b><span>${q.force} 忍众</span></div><div class="formation">${cells.join('')}</div>`;
  }
  function panel(s){
    return ['三队阵容','<p class="muted">'+(s.pick>=0?'再点一名待命的同类成员交换位置。':'点两张头像换位。在外队伍锁定。三队可齐赴同一镇，逐队交战。')+'</p>'+
      s.squads.map((q,i)=>summary(s,i,true)).join('')+
      '<p class="muted">标「试」的三名忍者仅用于本次九人演练。每名忍者和每只通灵兽只占一个位置。</p>'+Screen.btn(s.location==='field'&&s.section==='lineup'?'section:field':'close','完成','gold fill')];
  }
  return {swap,summary,panel,heroes,pets};
})();
