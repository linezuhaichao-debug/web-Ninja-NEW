/** 月轮川静态资料和选城算法。地图编号按北至南排列，甲贺 0，伊贺 1。 */
const Atlas = (() => {
  const factions = ['甲贺','伊贺'];
  const names = ['甲贺之里','青竹城','白鹭城','云隐城','鸦见城','望月城','朝日城','雾隐城','赤松城','黑羽城','夜雨城','伊贺之里'];
  const lanes = [[1,4,8],[0,2,5,6,9,11],[3,7,10]];
  const fronts = ['西线','中线','东线'];
  const mirror = id => 11-id;
  const half = [[0,1],[0,2],[0,3],[1,2],[2,3],[1,4],[2,5],[3,7],[4,5]];
  const roads = [...half,[5,6],...half.map(pair=>pair.map(mirror))];
  const points = [[50,8.6],[19.5,25.1],[50,25.1],[80.5,25.1],[19.5,41.7],[50,41.7]];
  const coords = points.concat(points.map(([x,y])=>[100-x,100-y]).reverse());
  const types = [
    ['烽火大道','中镇行军少 5 秒','天守'],
    ['竹林小径','远端两镇行军少 5 秒','竹关'],
    ['两翼浮桥','四个侧镇行军少 5 秒','浮桥'],
    ['山口开放','前往中镇只需 8 秒','山门'],
    ['山雾','敌方行军路线隐蔽','鸣川'],
    ['日月祭台','中镇夺旗进度翻倍','月轮']
  ];
  const centerNames = ['甲贺堡','青竹镇','白鹭镇','云隐镇','鸦见镇','月轮镇','朝阳镇','雾隐镇','赤松镇','黑羽镇','夜雨镇','伊贺堡'];
  const city = names.map((name,id)=>{
    const lane=lanes.findIndex(l=>l.includes(id)), big=lane===1, type=Math.min(id,mirror(id));
    return {id,name,lane,big,type,base:type===0,limit:big?4:3,yield:big?900:600,feature:types[type][0],effect:types[type][1],
      towns:big?['北桥镇','竹林镇','青石镇',centerNames[id],'西岭镇','东渡镇','南枫镇']:['林哨镇','石门镇',centerNames[id],'枫社镇','河港镇'],
      points:big?[[50,17],[21,31],[79,31],[50,48],[20,67],[80,67],[50,84]]:[[24,27],[74,27],[50,54],[24,78],[76,78]]};
  });
  const guildNames=[
    '影武堂 千鸟众 风林组 青岚社 白夜众 雷隐阁 星野堂 月见组 鸣砂众 鹿鸣社 天青阁 鹰羽组 江风堂 溪云众 云雀社 虎彻组 玄武门 桔梗盟 苍松社 晴空组 苍羽堂 竹影会',
    '赤月阁 鬼刃堂 夜行众 黑羽组 猩红社 焰火盟 夕照社 九曜阁 雨燕组 焚风堂 朱雀门 落枫社 赤狐组 炎华众 胧月组 鹤羽社 蝶舞阁 流火堂 金乌盟 赤潮组 天火堂 朱砂会'
  ].map(s=>s.split(' '));
  const guild = key => guildNames[Math.floor(key/100)][key%100];
  const leaders=['枫一','久藏','飞羽','枫岚','胧夜','红莲','半藏','叶月','疾风','白石','凛','晓','千寻','秋鹿','银杏','月下','苍炎','夜雨','八云','羽衣','七海','松风'];
  const chief = (key,me) => key===me?'你':leaders[(key+(key>=100?4:0))%leaders.length];
  const rewards=[[50,100],[100,120],[200,160],[300,200],[500,220]];
  const army=[[1600,0,0],[1500,10,20],[1400,20,30],[1300,30,50],[1200,40,100],[1100,45,200],[1000,50,300],[0,100,1000]];
  const penalty = n => army.find(a=>n>=a[0]);
  const middle = (c,k) => k===Math.floor(c.towns.length/2);
  const camps=[[10,6],[90,94]];

  /** 输入归属和未开放天数。输出三线名单、全体交界关系和补足名额的秘密忍道。 */
  function plan(owners,ages=[]) {
    const enemy=names.map(()=>[]), secrets=[];
    function link(a,b){if(owners[a]!==owners[b]){enemy[a].push(b);enemy[b].push(a)}}
    roads.forEach(([a,b])=>link(a,b));
    for(const j of [0,2]){
      const line=lanes[j];
      if(line.filter(i=>enemy[i].length).length>=2)continue;
      const b=line[1],a=owners[b]===0?11:0;
      secrets.push([a,b]);link(a,b);
    }
    const rank=i=>owners[i]===0?i:mirror(i);
    const pairs=lanes.map(l=>{
      const pool=l.filter(i=>enemy[i].length).sort((a,b)=>(ages[b]||0)-(ages[a]||0)||rank(a)-rank(b));
      return [pool[0],pool.find(i=>owners[i]!==owners[pool[0]])??pool[1]].sort((a,b)=>a-b);
    });
    return {pairs,active:pairs.flat(),enemy,secrets};
  }

  /** 出征时计算行军秒数。c 为城池资料，k 为镇序号，side 为出兵方，sec 为已开战秒数。 */
  function eta(c,k,side,sec){
    const i=side===0?k:c.towns.length-1-k;
    const normal=i<2?10:i>=c.towns.length-2?20:15;
    if(sec%120>=30)return normal;
    if(c.type===0&&middle(c,k))return normal-5;
    if(c.type===1&&normal===20)return 15;
    if(c.type===2&&[1,2,4,5].includes(k))return normal-5;
    if(c.type===3&&middle(c,k))return 8;
    return normal;
  }

  /** 按阵营和每晚轮换顺序生成模拟名册。两方都预留若干可报位，不占用玩家自己的组织编号。 */
  function roster(active,day){
    const lists={};let seq=[1,1];
    active.forEach((id,n)=>{
      const cap=city[id].limit;
      lists[id]=[0,1].map(side=>{
        // 两个阵营各有一个已有满编组织名册的战场，首晚分布在互为镜像的两翼。
        const busy=(day+4)%6;
        const count=cap-(n===(side===0?busy:5-busy)?0:1);
        return Array.from({length:count},()=>100*side+seq[side]++);
      });
    });
    return lists;
  }

  /** 演练快进到锁定时，模拟其他组织的最后一轮报名。原地补齐空位，每个组织只进一城。 */
  function fillRosters(lists){
    const slots=Object.entries(lists);
    for(const side of [0,1]){
      const used=new Set(slots.flatMap(([,sides])=>sides[side]));
      let key=side*100+1;
      for(const [id,sides] of slots){
        while(sides[side].length<city[id].limit){
          while(used.has(key))key++;
          sides[side].push(key++);
        }
      }
    }
  }
  return {factions,names,city,lanes,fronts,coords,mirror,roads,guild,chief,plan,roster,fillRosters,eta,rewards,penalty,middle,camps};
})();
