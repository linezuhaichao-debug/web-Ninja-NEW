const fs=require('fs');
const edit=(file,fn)=>fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')));
edit('battle.js',t=>t.replace('slot,energy:40','slot,attacks:0,energy:40').replace('function impact(f,u,a){',`const techniques=['飞火 · 追加一次火斩','落樱 · 治疗生命比例最低的队友','崩山 · 额外削韧','毒影 · 追击全体','雷光 · 追加落雷','归元 · 全队回复查克拉'];
function technique(f,u,t){
  switch(u.id){
    case 0:
      f.queue.push({at:f.time+.12,u,target:t,kind:'flame',base:u.atk*.58});break;
    case 1:{
      const low=living(f.units).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
      healParty(f,u.atk*.45,[low]);break;
    }
    case 2:hurt(f,u,t,u.atk*.25,'crush',18);break;
    case 3:f.queue.push({at:f.time+.2,u,target:t,kind:'shadow',base:u.atk*.45,all:true});break;
    case 4:lightning(f,u,t);break;
    case 5:for(const ally of living(f.units))ally.energy=Math.min(100,ally.energy+9);break;
  }
}
function impact(f,u,a){`).replace("hurt(f,u,t,u.atk,'cut');","hurt(f,u,t,u.atk,'cut');\n    if(++u.attacks%4===0)technique(f,u,t);")
.replace('if(f.pet===9){f.freeze=f.time+3;for(const e of f.enemies){e.action=null;e.cd=f.freeze+.1;}}','if(f.pet===9){f.freeze=f.time+3;for(const e of f.enemies){e.action=null;e.cd=f.freeze+.1;}}')
.replace('}else if(now>=u.cd){','}else if(now>=u.cd&&(!u.enemy||now>=f.freeze)){'));
edit('battleUI.js',t=>t.replace("return skillIcon(schoolIcons[tag])", "return skillIcon(({moon:'明镜',star:'蝶毒',crit:'落雷',echo:'破空',flare:'焚天啸'})[k]||schoolIcons[tag])")
.replace("heroes[u.id][3]+'</p>'","heroes[u.id][3]+'<br>每 4 次普攻触发'+techniques[u.id]+'</p>'")
.replace("点击格子锁定或解锁，还能免费重转一次","点格子锁定或解锁，还能免费重转一次"));
edit('style.css',t=>t.replaceAll("url(assets/field.png)","var(--battlefield)").replace("--gold: #ffda88;","--gold: #ffda88;\n  --battlefield:url(assets/field.png);"));
edit('battleView.js',t=>t.replace("['link','ult','pet','storm','shadow','flame']", "['link','ult','pet','storm','shadow','flame','crush']").replace("const last=fx.slice().reverse().find(x=>x.kind==='link');","const last=fx.find(x=>x.callout&&e.at-x.at<.56);").replace("if(!last||e.at-last.at>.56)","if(!last)"));

