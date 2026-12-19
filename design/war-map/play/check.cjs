/** 运行 node design/war-map/play/check.cjs，直接验证试玩的沙盘、编队和城战逻辑。 */
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const source=['world','battle','districts','camera','expedition','campaign','formation'].map(file=>fs.readFileSync(path.join(__dirname,file+'.js'),'utf8')).join('\n');
const {A,B,C,E,F,D,K}=new Function(source+'\nreturn {A:Atlas,B:Battle,C:Campaign,E:Expedition,F:Formation,D:Districts,K:Camera}')();
const sorted=xs=>xs.slice().sort((a,b)=>a-b);

/** 逐一检验所有领土组合与换边后的同一局势。第二组等候时间用于覆盖轮换优先级。 */
function frontiers(){
  const start=C.create();
  assert.deepEqual(start.plan.pairs,[[4,8],[5,6],[3,7]]);
  assert.deepEqual(sorted(C.create(0,'siege').plan.active),[0,1,2,3,4,7]);
  for(const side of [0,1]){
    const own=A.city.filter(c=>start.owners[c.id]===side);
    assert.equal(own.length,6);
    assert.equal(own.reduce((n,c)=>n+c.towns.length,0),36);
    assert.equal(own.filter(c=>start.plan.active.includes(c.id)).length,3);
  }
  for(let mask=0;mask<1024;mask++){
    const owners=[0,...Array.from({length:10},(_,i)=>mask>>i&1),1];
    for(const ages of [Array(12).fill(0),owners.map((_,i)=>(i*i+mask)%7)]){
      const p=A.plan(owners,ages),flip=A.plan(owners.map(x=>1-x).reverse(),ages.slice().reverse());
      assert.equal(new Set(p.active).size,6);
      assert.equal(p.active.reduce((n,id)=>n+A.city[id].towns.length,0),34);
      assert.equal(p.active.reduce((n,id)=>n+A.city[id].limit,0),20);
      assert.deepEqual(sorted(p.active.map(A.mirror)),sorted(flip.active));
      p.pairs.forEach((line,i)=>{
        assert.equal(line.length,2);
        for(const id of line){
          assert.equal(A.city[id].lane,i);
          assert.ok(p.enemy[id].some(enemy=>owners[id]!==owners[enemy]&&
            [...A.roads,...p.secrets].some(link=>link.includes(id)&&link.includes(enemy))));
        }
      });
    }
  }
  for(const c of A.city)for(const sec of [0,29,30,119,120]){
    c.towns.forEach((_,i)=>assert.equal(A.eta(c,i,0,sec),A.eta(c,c.towns.length-1-i,1,sec)));
  }
}

/** 验证满员时改报的原子性、报名锁定、容量与双阵营一致性。 */
function seats(){
  for(const side of [0,1]){
    const s=C.create(side),first=s.city;
    assert.equal(first,side?6:5);
    assert.equal(C.register(s,first),'');
    assert.match(C.register(s,side?4:7),/已满/);
    assert.equal(s.signed,first);
    assert.ok(s.lists[first][side].includes(s.key));
    assert.equal(C.register(s,3),'');
    assert.ok(!s.lists[first][side].includes(s.key));
    assert.equal(C.cancel(s),true);
    assert.equal(C.lock(s),false);
    assert.equal(C.register(s,first),'');
    assert.equal(C.lock(s),true);
    assert.match(C.register(s,3),/锁定/);
    assert.equal(C.cancel(s),false);
    for(const team of [0,1]){
      const keys=Object.values(s.lists).flatMap(r=>r[team]);
      assert.equal(keys.length,20);
      assert.equal(new Set(keys).size,20);
      assert.ok(keys.every(k=>A.guild(k)&&Math.floor(k/100)===team));
    }
    assert.equal(s.battle.units.length,40);
    assert.equal(s.battle.units.filter(u=>u.self).length,3);
  }
}

/** 用单人单镇检查占领满 30 格后才计分，以及无人驻守、同分、双方无分的判法。 */
function scoring(){
  const b=B.create(4,[[0],[]],1,C.create()),u=B.me(b);
  b.units=[u];
  assert.equal(B.send(b,u,0),true);
  assert.equal(B.send(b,u,2),false);
  while(b.sec<39)B.tick(b);
  assert.equal(b.towns[0].flag,0);
  assert.equal(u.points,10);
  assert.deepEqual(b.score,[0,0]);
  assert.equal(B.result(b,1).winner,1);
  assert.equal(B.result(b,1).top,null);
  B.home(b,u,'换防');B.tick(b);
  assert.deepEqual(b.score,[1,0]);
  b.score=[1,1];assert.equal(B.result(b,1).winner,0);
  b.towns[1].flag=1;assert.equal(B.result(b,1).winner,1);
  assert.equal(u.force,2000);
  const g=B.create(2,[[0,1],[100]],1);
  g.score=[10,9];g.guilds[2].points=999;
  g.guilds[0].points=g.guilds[1].points=20;
  g.guilds[1].capture=10;
  assert.equal(B.result(g,1).top,1);
}

/** 构造满负荷的单镇队列，仅验证匹配算法能并发配对，不代表线上性能测试。 */
function pairings(){
  const b=B.create(5,[[0],[100]],1,C.create());
  const templates=[b.units[0],b.units[5]];
  b.units=Array.from({length:720},(_,id)=>({...templates[Number(id>=360)],id,self:id<3,slot:id%3,cool:{},stats:{},at:3}));
  B.tick(b);assert.equal(b.duels.length,360);
  assert.equal(B.home(b,B.me(b),'交手中'),false);
  for(let i=0;i<15;i++)B.tick(b);
  assert.ok(b.units.every(u=>u.force===1800&&u.points>=5));
  assert.equal(b.units.reduce((n,u)=>n+u.deaths,0),360);
}

/** 真实连续两夜的控制流程，含军令、手动派遣、兵耗、招募、领奖与结算幂等。 */
function campaign(){
  const s=C.create();
  C.register(s,5);C.lock(s);C.start(s);
  const b=s.battle,u=B.me(b);
  b.order=3;C.advance(s,5);
  assert.equal(u.to,-1);
  assert.equal(b.units.filter(v=>v.key===s.key&&v.to===3).length,2);
  assert.equal(C.recruit(s,30010),false);
  assert.equal(C.recruit(s,1000),true);
  assert.equal(s.food,2900);assert.equal(s.reserve,1000);
  let sorties=0;
  while(s.phase==='fight'){
    if(!u.duel&&u.at<0&&u.to<0){
      if(u.force<1000){
        assert.equal(B.send(b,u,3),false);
        if(s.reserve===0&&s.food>=100)C.recruit(s,1000);
        C.supply(s);
      }
      if(u.force>=1000){
        assert.ok(B.send(b,u,sorties++%7));
        assert.equal(C.supply(s),0);
      }
    }
    if(u.at>=0&&!u.duel&&b.sec-u.wait>20)B.home(b,u,'调防');
    C.advance(s,1);
  }
  assert.ok(sorties>5&&u.points>=50);
  assert.equal(s.force+s.reserve,2000+(3000-s.food)*10-(u.kills+u.deaths)*200);
  assert.equal(s.outcome.settled.length,6);
  assert.equal(s.holders[5],s.outcome.own.holder);
  assert.ok(s.outcome.settled.every(r=>r.score[0]+r.score[1]<=B.END*A.city[r.id].towns.length));
  const gained=C.claim(s);assert.ok(gained>0);assert.equal(C.claim(s),0);
  const {force,reserve,food,stock,medals}=s;
  const owned=s.owners.slice(),holders=s.holders.slice(),ledger=JSON.stringify(s.inventory);
  C.advance(s,1800);assert.equal(JSON.stringify(s.inventory),ledger);
  C.next(s);
  assert.equal(s.day,2);assert.equal(s.phase,'signup');
  assert.deepEqual(s.owners,owned);assert.deepEqual(s.holders,holders);
  assert.deepEqual([s.force,s.reserve,s.food,s.stock,s.medals],[force,reserve,food+3000,stock,medals]);
  C.register(s,s.city);C.lock(s);C.start(s);C.advance(s,1800);
  assert.equal(s.phase,'end');assert.equal(B.me(s.battle).points,0);
  assert.equal(s.bonus,0);
}

/** 用正常派遣接口打完一场可复现的胜局，验证最高档奖励、驻城收益、城主与次日补领。 */
function title(){
  const s=C.create(1);
  C.register(s,6);C.lock(s);C.start(s);
  C.recruit(s,30000);
  while(s.phase==='fight'){
    for(let i=0;i<3;i++){
      C.choose(s,i);
      if(s.force<1600)C.supply(s);
    }
    for(const u of B.free(s.battle))B.send(s.battle,u,1+2*u.slot);
    C.advance(s,1);
  }
  assert.equal(s.holders[6],s.key);
  assert.equal(s.stock,A.city[6].yield);
  assert.ok(B.profile(s.battle).points>=500);
  assert.equal(s.medals,100);
  C.next(s);
  assert.equal(s.medals,900);
  assert.equal(s.holders[6],s.key);
}

/** 三队同镇互不覆盖，三次有效交战独立扣兵，个人、组织和领奖总账一致。 */
function sameTown(){
  const s=C.create();C.register(s,5);C.lock(s);C.start(s);
  const b=s.battle;
  assert.equal(B.free(b).length,3);
  for(const u of B.free(b))assert.ok(B.send(b,u,3));
  assert.equal(B.free(b).length,0);
  assert.ok(E.reason(s,'scout',2));
  assert.equal(F.swap(s,0),false);
  C.advance(s,15);
  assert.equal(B.at(b,3).filter(u=>u.self).length,3);
  const start=b.sec;C.step(s);assert.ok(b.sec>start&&b.sec-start<=60);
  const profile=B.profile(b);
  assert.ok(profile.points>0);
  assert.equal(s.squads.reduce((n,q)=>n+q.force,0),6000-200*(profile.kills+profile.deaths));
  assert.equal(b.guilds.find(g=>g.key===s.key).points,b.units.filter(u=>u.key===s.key).reduce((n,u)=>n+u.points,0));
  const solo=B.create(4,[[0],[]],1,C.create());
  solo.units=solo.units.filter(u=>u.self);
  for(const u of solo.units)B.send(solo,u,0);
  while(solo.sec<19)B.tick(solo);
  assert.equal(solo.towns[0].flag,0);
  assert.equal(B.profile(solo).points,10);
  B.tick(solo);assert.deepEqual(solo.score,[1,0]);
}

/** 每个目标独立，下令受三编队和剩余次数限制，不受同名目标影响。 */
function outdoor(){
  for(const side of [0,1]){
    const s=C.create(side),cut=C.create(side,'siege');
    const cid=side?6:5,cart='cart-'+cid+'-1',site='shrine-'+cid+'-1';
    assert.ok(E.plot(cut,cart).shortened);
    assert.ok(E.plot(cut,site).travel>E.plot(s,site).travel);
    assert.equal(F.swap(s,0),false);assert.ok(F.swap(s,6));
    assert.equal(new Set(s.squads.flatMap(q=>q.heroes)).size,9);
    for(const [n,id] of ['scout-'+cid+'-1',cart,site].entries())assert.equal(E.send(s,id,n),'');
    assert.ok(E.send(s,'boss-'+cid+'-1',0));assert.equal(C.supply(s),0);
    C.register(s,s.city);C.lock(s);C.start(s);
    const b=s.battle;assert.equal(B.free(b).length,0);
    assert.equal(B.send(b,B.me(b),3),false);
    C.advance(s,34);assert.equal(B.free(b).length,1);
    assert.equal(s.squads[0].force,1900);
    assert.ok(B.send(b,B.me(b,0),3));
    C.advance(s,86);assert.ok(s.food>=3160);assert.equal(s.squads[1].force,1800);
    assert.equal(s.field.sec,b.sec);
    const v=s.field.relics[site];
    while(!v.done&&s.field.sec<420)C.advance(s,1);
    assert.ok(v.done);assert.ok(Number.isFinite(v.units[0].first));
    assert.equal(s.materials,v.reward);
    C.advance(s,v.next-s.field.sec);assert.equal(s.field.relics[site].total,0);
    const a=C.create(side);a.field.risk=false;
    const raid=D.regions[cid].find(id=>D.kind(id)==='raid'&&!E.reason(a,id));
    for(const [i,id] of [cart,raid,'boss-'+cid+'-1'].entries())assert.equal(E.send(a,id,i),'');
    E.complete(a);
    assert.equal(a.squads[0].force,2000);assert.equal(a.squads[1].force,1800);
    assert.equal(a.squads[2].force,1900);assert.equal(a.materials,12);
    assert.ok(a.food>=3100);assert.equal(E.jobs(a).length,0);
  }
}
/** 射线穿越当前城市边界奇数次即在地块内，避免自动布局把野外点移到其他领地。 */
function within([x,y],border){
  let inside=false;
  for(let i=0;i<border.length;i++){
    const [a,b]=border[i],[c,d]=border[(i+1)%border.length];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
/** 输入开局情境，统计 30 分钟内每秒有效的争夺点数量。此项不代表真实在线并发压测。 */
function availability(scenario){
  const s=C.create(0,scenario);
  let min=Infinity,sum=0,below=0;
  for(let t=0;t<1800;t++){
    const open=D.relics.filter(id=>!E.entry(s,id)).length;
    min=Math.min(open,min);sum+=open;
    if(open*E.seats<300)below++;
    E.tick(s);
  }
  console.log((scenario==='start'?'初始战线':'本里受围')+' · 可赶到秘藏数最低 '+min+'，平均 '+(sum/1800).toFixed(1)+'，名义席位不足 300 的时长 '+below+' 秒。');
  assert.ok(min>0&&sum<=1800*D.relics.length);
}
/** 检查十二个行政区的目标规模、换点、独立刷新与跨城出发。 */
function districts(){
  const s=C.create();
  assert.equal(new Set(D.ids).size,348);
  assert.equal(D.relics.length,72);
  assert.equal(new Set(Object.values(s.field.relics).map(v=>v.units)).size,72);
  for(const c of A.city){
    assert.deepEqual(D.types.map(k=>D.regions[c.id].filter(id=>D.kind(id)===k).length),[15,3,2,3,3,2,1]);
    for(const id of D.regions[c.id]){
      const p=E.plot(s,id);
      assert.ok(p.point.every(n=>n>0&&n<100));
      assert.ok(within(p.point,D.borders[c.id]),id+' 越界');
      assert.ok(p.path.length>=2);assert.equal(s.owners[p.from],s.side);
      if(D.relic(id))assert.equal(s.field.relics[id].goal,D.grades[D.kind(id)].goal);
    }
  }
  const special=D.relics[0],contest=s.field.relics[special];
  const before=contest.units;
  contest.units=Array.from({length:E.seats},()=>({side:0,here:true}));
  assert.ok(E.reason(s,special).includes('已满'));contest.units=before;
  // 六处秘藏须分居城池两侧，不能只沿某条地形线放置。
  for(const c of A.city){
    const positions=D.regions[c.id].filter(D.relic).map(id=>D.sites[id].point);
    for(const axis of [0,1]){
      assert.ok(positions.some(p=>p[axis]<A.coords[c.id][axis]));
      assert.ok(positions.some(p=>p[axis]>A.coords[c.id][axis]));
    }
  }
  const scouts=D.regions[5].filter(id=>E.kind(id)==='scout');
  for(let i=0;i<3;i++)assert.equal(E.send(s,scouts[i],i),'');
  for(let t=0;t<35;t++)E.tick(s);
  assert.equal(s.field.runs.scout,3);assert.ok(E.reason(s,scouts[1]).includes('刷新'));
  assert.equal(E.reason(s,scouts[4]),'');assert.ok(s.field.clear[5]&&!s.field.clear[6]);
  for(let t=0;t<40;t++)E.tick(s);
  assert.equal(E.reason(s,scouts[1]),'');
  s.field.runs.scout=5;assert.equal(E.send(s,scouts[0],0),'');
  assert.ok(E.reason(s,scouts[1],1).includes('预留'));
  const h=C.create(),relics=D.regions[5].filter(D.relic);
  assert.equal(E.send(h,relics[0],0),'');assert.ok(E.reason(h,relics[0],1));
  assert.equal(E.send(h,relics[1],1),'');assert.equal(E.send(h,relics[2],2),'');
  E.complete(h);assert.equal(E.jobs(h).length,0);assert.ok(h.field.runs.relic<=3);
  assert.ok(h.field.log.every(e=>!e.text.includes('未参加')));
  const v=K.anchor(K.view(50,50,1),[.25,.3],[.25,.3],5);
  assert.equal(v.x-.25*100/v.z,25);assert.equal(v.y-.2*100/v.z,30);
  assert.deepEqual(K.view(-20,120,100),{x:3.125,y:96.875,z:16});
  assert.deepEqual(K.view(25,30,.5),{x:50,y:50,z:1});
}
/** 最后 1 点触发结算，前三次领奖扣次数；重复轮换不会重复发奖。 */
function relicReward(){
  const s=C.create(),id='shrine-5-1',v=s.field.relics[id];
  const g=D.grades.shrine;
  for(const u of v.units){u.here=false;u.ready=Infinity;u.pts=0;u.duel=null}
  assert.equal(E.send(s,id),'');
  const t=s.squads[0].job.travel;
  for(let i=0;i<t;i++)E.tick(s);
  assert.equal(v.units[0].pts,1);
  v.total=v.units[0].pts=g.goal-1;
  const cash=s.food;
  E.tick(s);assert.ok(v.done);assert.equal(E.rank(v)[0].i,0);
  assert.equal(s.materials,g.materials);assert.equal(s.food,cash+g.food);
  assert.equal(s.field.runs.relic,1);
  for(let i=0;i<20;i++)E.tick(s);
  assert.notEqual(s.field.relics[id],v);assert.equal(s.field.runs.relic,1);
  s.field.runs.relic=3;
  assert.match(E.reason(s,id),/次数/);
}
relicReward();availability('start');availability('siege');districts();frontiers();seats();scoring();pairings();campaign();title();sameTown();outdoor();
console.log('通过相机缩放与边界、348 个野外目标、独立秘藏排行与次数预留、1,024 种领地、三队同镇、360 对并行、换将、清剿、护送、截镖、夺宝、跨图占用与结算检查。');
