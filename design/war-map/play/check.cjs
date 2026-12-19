/** 运行 node design/war-map/play/check.cjs，直接验证试玩使用的三个逻辑模块。 */
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const source=['world','battle','campaign'].map(file=>fs.readFileSync(path.join(__dirname,file+'.js'),'utf8')).join('\n');
const {A,B,C}=new Function(source+'\nreturn {A:Atlas,B:Battle,C:Campaign}')();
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
    assert.equal(s.battle.units.length,24);
    assert.equal(s.battle.units.filter(u=>u.self).length,1);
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
  const templates=[b.units[0],b.units[3]];
  b.units=Array.from({length:240},(_,id)=>({...templates[Number(id>=120)],id,self:id===0,cool:{},stats:{},at:3}));
  B.tick(b);assert.equal(b.duels.length,120);
  assert.equal(B.home(b,B.me(b),'交手中'),false);
  for(let i=0;i<15;i++)B.tick(b);
  assert.ok(b.units.every(u=>u.force===1800&&u.points>=5));
  assert.equal(b.units.reduce((n,u)=>n+u.deaths,0),120);
}

/** 真实连续两夜的控制流程，含军令、手动派遣、兵耗、招募、领奖与结算幂等。 */
function campaign(){
  const s=C.create();
  C.register(s,5);C.lock(s);C.start(s);
  const b=s.battle,u=B.me(b);
  b.order=3;C.advance(s,5);
  assert.equal(u.to,-1);
  assert.equal(b.units.filter(v=>v.key===s.key&&v.to===3).length,2);
  assert.equal(C.recruit(s,10000),false);
  assert.equal(C.recruit(s,1000),true);
  assert.equal(s.food,800);assert.equal(s.reserve,1000);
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
  assert.equal(s.force+s.reserve,2000+(900-s.food)*10-(u.kills+u.deaths)*200);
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
  assert.deepEqual([s.force,s.reserve,s.food,s.stock,s.medals],[force,reserve,food+900,stock,medals]);
  C.register(s,s.city);C.lock(s);C.start(s);C.advance(s,1800);
  assert.equal(s.phase,'end');assert.equal(B.me(s.battle).points,0);
  assert.equal(s.bonus,0);
}

/** 用正常派遣接口打完一场可复现的胜局，验证最高档奖励、驻城收益、城主与次日补领。 */
function title(){
  const s=C.create(1);
  C.register(s,6);C.lock(s);C.start(s);
  const u=B.me(s.battle);
  C.recruit(s,9000);
  while(s.phase==='fight'){
    if(u.at<0&&u.to<0){
      if(u.force<1600)C.supply(s);
      if(!B.send(s.battle,u,6)){C.advance(s,1800);break}
    }
    const start=s.battle.sec;
    C.step(s);
    assert.ok(s.battle.sec>start&&s.battle.sec-start<=60);
  }
  assert.equal(s.holders[6],s.key);
  assert.equal(s.stock,A.city[6].yield);
  assert.ok(u.points>=500);
  assert.equal(s.medals,100);
  C.next(s);
  assert.equal(s.medals,900);
  assert.equal(s.holders[6],s.key);
}

frontiers();seats();scoring();pairings();campaign();title();
console.log('通过 1,024 种领地与镜像、行军、报名、并行配对、归属、兵耗、补员、领奖及跨夜检查。');
